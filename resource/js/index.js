import App from './App.js';


document.addEventListener('DOMContentLoaded', () => {
  // index.js가 DOM 요소를 찾아 App 클래스에 전달
  const $app = document.getElementById('app');
  new App($app);
});
