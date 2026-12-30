// The behaviour of the page `/offline/index.html` of an app: it shows the images of its appearance, and the button tries
// again. appearance.js stands before it and has set what was chosen on this device.
/* global document, location, matchMedia */
{
  const { dataset, style } = document.documentElement;
  dataset.appearance = ['light', 'dark'].includes(style.colorScheme)
    ? style.colorScheme
    : matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';

  document.querySelector('button').addEventListener('click', ({ currentTarget }) => {
    currentTarget.disabled = true; // until the server answers or the page comes again
    location.reload();
  });
}
