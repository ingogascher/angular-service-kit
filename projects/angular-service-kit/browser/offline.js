// The behaviour of the page `/offline/index.html` of an app: it shows the images of its appearance, colours the frame of the
// device as AppearanceStore does, and the button tries again. appearance.js stands before it and has set what was chosen
// on this device.
/* global document, getComputedStyle, location, matchMedia, performance */
{
  const { body, documentElement } = document;
  const { dataset, style } = documentElement;
  dataset.appearance = ['light', 'dark'].includes(style.colorScheme)
    ? style.colorScheme
    : matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', getComputedStyle(body).backgroundColor);

  const button = document.querySelector('button');
  button.addEventListener('click', () => {
    button.disabled = true; // until the server answers or the page comes again
    document.querySelector('p').textContent = '';
    location.reload();
  });
  if (performance.getEntriesByType('navigation')[0]?.type === 'reload') {
    button.focus(); // tried in vain: it goes on where it was
  }
}
