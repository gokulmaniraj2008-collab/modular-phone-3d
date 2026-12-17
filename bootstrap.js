const errorBox = document.querySelector('#render-error');
const errorMessage = document.querySelector('#render-error-message');

import('./app.js').catch(error => {
  if (!errorBox.hidden) return;
  console.error('Could not load the 3D scene.', error);
  errorMessage.textContent = 'The 3D engine could not load. Check your internet connection and refresh the page.';
  errorBox.hidden = false;
});
