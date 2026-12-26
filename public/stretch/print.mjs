const button = document.querySelector('#print');
button.hidden = false;
button.addEventListener('click', () => window.print());
if (new URLSearchParams(location.search).has('print')) window.addEventListener('load', () => window.print());
