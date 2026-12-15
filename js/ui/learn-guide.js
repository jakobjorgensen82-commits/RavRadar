import { getLanguage, setLanguage } from '../i18n.js?v=4.0.606';

const requestedDanish = new URL(location.href).searchParams.get('lang') === 'da';
const language = requestedDanish ? setLanguage('da') : getLanguage();

if (language === 'da') {
  initialiseTopicSearch();
} else {
  const translation = new URL('./learn-international.html', location.href);
  translation.searchParams.set('lang', language);
  translation.hash = location.hash;
  location.replace(translation);
}

function initialiseTopicSearch() {
  const panel = document.querySelector('#emnesoegning');
  const search = document.querySelector('#soeg-laering');
  const result = document.querySelector('#emnesoegning-resultat');
  const topics = [...document.querySelectorAll('#emneoversigt a')];
  if (!panel || !search || !result || topics.length === 0) return;

  const normalize = (text) => text.toLocaleLowerCase('da-DK').normalize('NFD')
    .replace(/\p{Diacritic}/gu, '').replace(/[æø]/gu, (letter) => letter === 'æ' ? 'ae' : 'o');
  const index = topics.map((link) => ({
    link,
    terms: normalize(link.textContent + ' ' + (link.dataset.find || '')),
  }));

  const find = () => {
    const words = normalize(search.value).trim().split(/\s+/).filter(Boolean);
    let matches = 0;
    for (const { link, terms } of index) {
      link.hidden = !words.every((word) => terms.includes(word));
      if (!link.hidden) matches++;
    }
    result.textContent = words.length === 0 ? '' : matches === 0
      ? 'Ingen emner fundet. Prøv fx ålegræs, vandstand eller ravlygte.'
      : matches === 1 ? '1 emne fundet.' : matches + ' emner fundet.';
  };
  panel.hidden = false;
  find();
  search.addEventListener('input', find);
}
