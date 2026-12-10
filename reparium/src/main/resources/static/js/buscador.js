document.querySelectorAll('[data-codigo]').forEach(function (input) {
  input.addEventListener('input', function () {
    input.value = input.value.toUpperCase().replace(/[^A-Z0-9-]/g, '');
  });
});