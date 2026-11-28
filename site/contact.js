// Sur GitHub Pages, l'adresse est https://PSEUDO.github.io/DEPOT/ :
// on en déduit la page « Issues » du dépôt pour le contact, sans publier d'adresse e-mail.
(() => {
  const { hostname, pathname } = location;
  if (!hostname.endsWith('.github.io')) return;
  const pseudo = hostname.split('.')[0];
  const depot = pathname.split('/').filter(Boolean)[0];
  if (!depot || depot.endsWith('.html')) return;
  const url = `https://github.com/${pseudo}/${depot}/issues`;
  for (const lien of document.querySelectorAll('.lien-contact')) {
    lien.href = url;
    lien.textContent = 'écrivez-nous sur la page « Issues » du projet GitHub';
  }
})();
