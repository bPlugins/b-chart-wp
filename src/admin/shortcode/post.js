import './post.scss';

window.copyBPbcAdminShortcode = (id) => {
  var input = document.querySelector('#bPbcAdminShortcode-' + id + ' input');
  var tooltip = document.querySelector('#bPbcAdminShortcode-' + id + ' .tooltip');
  input.select();
  input.setSelectionRange(0, 30);
  document.execCommand('copy');
  tooltip.innerHTML = wp.i18n.__('Copied Successfully!', 'b-chart');
  setTimeout(() => {
    tooltip.innerHTML = wp.i18n.__('Copy To Clipboard', 'b-chart');
  }, 1500);
};

// The list-table shortcode field carries data-bpbcb-copy="<post id>" instead of an inline onclick.
document.addEventListener('click', (event) => {
  const input = event.target.closest && event.target.closest('input[data-bpbcb-copy]');
  if (input) {
    window.copyBPbcAdminShortcode(input.getAttribute('data-bpbcb-copy'));
  }
});
