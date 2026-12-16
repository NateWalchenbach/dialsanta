const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { JSDOM } = require('jsdom');

const read = file => readFileSync(join(__dirname, '..', file), 'utf8');
const locales = JSON.parse(read('localization/languages.json'));

test('localized character badges and dialogs agree on availability', async () => {
  for (const { code } of locales) {
    const prefix = code === 'en' ? '' : code + '/';
    const catalog = JSON.parse(read(`localization/catalogs/${code}.json`));
    const { window } = new JSDOM(read(prefix + 'index.html'), {
      url: `https://dialsanta.app/${prefix}?lang=${code}`, runScripts: 'outside-only'
    });
    try {
      window.matchMedia = () => ({ matches: true, addEventListener() {} });
      window.HTMLMediaElement.prototype.pause = () => {};
      window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
      const doc = window.document;
      for (const file of ['language-registry.js', 'language.js', `i18n/${code}.js`, 'launch.js']) {
        assert.ok(doc.querySelector(`script[src^="/${file}?"]`), code + ' ' + file);
        window.eval(read(file));
      }
      const dialog = doc.querySelector('#character-dialog');
      for (const id of ['pip', 'comet', 'mrsclaus', 'crumble', 'flurry']) {
        const label = code + ' ' + id;
        const button = doc.querySelector(`[data-character="${id}"]`);
        const upcoming = id === 'crumble' || id === 'flurry';
        const badge = upcoming ? catalog['launch_status_' + id] : catalog.launch_status_comet;
        assert.equal(button.querySelector('small').textContent, badge, label);
        button.click();
        assert.ok(dialog.open, label);
        let note = upcoming ? catalog.launch_coming_availability : catalog.launch_unlock_availability;
        if (id === 'comet' || id === 'pip') note += ' ' + catalog['launch_' + id + '_language'];
        assert.equal(dialog.querySelector('.character-availability').textContent, note, label);
        assert.equal(dialog.querySelector('a').dataset.download, 'character-' + id, label);
        dialog.open = false;
      }
    } finally {
      // Let the video observer handle dialog changes before disposing the DOM.
      await new Promise(resolve => setImmediate(resolve));
      window.close();
    }
  }
});
