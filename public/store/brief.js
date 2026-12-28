const draft = document.querySelector('#draft');
const copy = document.querySelector('#copy');
const statusLine = document.querySelector('#status');
const sample = document.querySelector('#sample');
copy.hidden = false;
copy.onclick = async () => {
  if (!draft.value.trim()) { draft.focus(); return; }
  try {
    await navigator.clipboard.writeText(draft.value);
    statusLine.textContent = 'Copied. Nothing posted.';
  } catch {
    draft.focus();
    draft.select();
    statusLine.textContent = 'Copy the selected text manually.';
  }
};
draft.oninput = () => { statusLine.textContent = ''; };
if (sample) {
  const templates = [draft.value, 'We’d like a set of prints for our exhibition. Visitors should take home …', 'We’d like a live show for our gathering. The audience should be able to …'];
  sample.hidden = false;
  sample.onclick = () => {
    if (draft.value && !templates.includes(draft.value) && !confirm('Replace your draft with the sample?')) return;
    draft.value = templates[document.querySelector('#kind').selectedIndex];
    statusLine.textContent = '';
    draft.focus();
  };
}
