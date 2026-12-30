// The behaviour of the page `/offline/index.html` of an app: it shows itself as light or dark as the app, and the button
// tries again. Key and values are the ones of AppearanceStore, as in appearance.js.
/* global document, localStorage, location, matchMedia */
{
  let choice = null;
  try {
    choice = localStorage.getItem('appearance');
  } catch {
    // The browser forbids storage: the page follows the device.
  }
  const isDark =
    choice === 'dark' || (choice !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.appearance = isDark ? 'dark' : 'light';

  document.querySelector('button').addEventListener('click', ({ currentTarget }) => {
    currentTarget.disabled = true; // until the server answers or the page comes again
    location.reload();
  });
}
