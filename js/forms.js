(function () {
  'use strict';

  function showMessage(element, message, isError) {
    element.textContent = message;
    element.classList.toggle('error', Boolean(isError));
    element.hidden = false;
    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function setDateLimits() {
    document.querySelectorAll('input[type="date"]').forEach(function (input) {
      input.max = new Date().toISOString().slice(0, 10);
    });
  }
  setDateLimits();

  document.querySelectorAll('[data-report-form]').forEach(function (form) {
    const message = form.parentElement.querySelector('.form-message');
    const fileInput = form.querySelector('input[type="file"]');
    const preview = form.querySelector('.image-preview');
    const previewImage = preview.querySelector('img');
    const removeButton = preview.querySelector('.remove-image');
    let previewUrl = '';

    function clearImagePreview() {
      preview.hidden = true;
      previewImage.removeAttribute('src');
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = '';
    }

    fileInput.addEventListener('change', function () {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        fileInput.value = '';
        clearImagePreview();
        showMessage(message, 'Please choose a JPG, PNG, or WebP image.', true);
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        fileInput.value = '';
        clearImagePreview();
        showMessage(message, 'That image is larger than 5 MB. Please choose a smaller file.', true);
        return;
      }
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = URL.createObjectURL(file);
      previewImage.src = previewUrl;
      preview.hidden = false;
      message.hidden = true;
    });

    removeButton.addEventListener('click', function () {
      fileInput.value = '';
      clearImagePreview();
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const file = fileInput.files && fileInput.files[0];
      const fields = new FormData(form);
      const newItem = {
        id: 'report-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7),
        name: String(fields.get('name')).trim(),
        category: String(fields.get('category')),
        location: String(fields.get('location')).trim(),
        date: String(fields.get('date')),
        status: form.dataset.status,
        description: String(fields.get('description')).trim(),
        image: ''
      };

      function saveReport() {
        try {
          const existing = JSON.parse(localStorage.getItem('findit-reports') || '[]');
          if (!Array.isArray(existing)) throw new Error('Stored report data is not a list.');
          existing.unshift(newItem);
          localStorage.setItem('findit-reports', JSON.stringify(existing));
          showMessage(message, 'Your ' + newItem.status.toLowerCase() + ' item was posted! Redirecting to the campus board…', false);
          form.reset();
          clearImagePreview();
          window.setTimeout(function () { window.FindIt.navigateWithTransition('browse.html'); }, 1100);
        } catch (error) {
          console.error('Unable to save this FindIt demo report.', error);
          showMessage(message, 'We couldn’t save this report in your browser. Check available storage and try again.', true);
        }
      }

      if (!file) {
        saveReport();
        return;
      }
      const reader = new FileReader();
      reader.addEventListener('error', function () {
        showMessage(message, 'The image could not be read. Please choose it again or post without a photo.', true);
      });
      reader.addEventListener('load', function () {
        newItem.image = reader.result;
        saveReport();
      });
      reader.readAsDataURL(file);
    });
  });

  document.querySelectorAll('[data-auth-form]').forEach(function (form) {
    const message = form.parentElement.querySelector('.form-message');
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const fields = new FormData(form);
      const email = String(fields.get('email')).trim().toLowerCase();
      const returnTo = new URLSearchParams(window.location.search).get('returnTo');

      if (form.dataset.authForm === 'register') {
        const password = String(fields.get('password'));
        const confirmPassword = String(fields.get('confirmPassword'));
        if (password !== confirmPassword) {
          showMessage(message, 'Your passwords don’t match. Please check and try again.', true);
          form.elements.confirmPassword.focus();
          return;
        }
        try {
          localStorage.setItem('findit-demo-user', JSON.stringify({ name: String(fields.get('name')).trim(), email: email }));
        } catch (error) {
          console.error('Unable to save FindIt demo account state.', error);
          showMessage(message, 'We couldn’t save your demo account in this browser. Please check browser storage settings.', true);
          return;
        }
        showMessage(message, 'Your demo account is ready! You can now browse and submit claim requests.', false);
        window.setTimeout(function () { window.FindIt.navigateWithTransition('browse.html'); }, 1100);
        return;
      }

      try {
        localStorage.setItem('findit-demo-user', JSON.stringify({ email: email }));
      } catch (error) {
        console.error('Unable to save FindIt demo sign-in state.', error);
        showMessage(message, 'We couldn’t save your demo sign-in. Please check browser storage settings.', true);
        return;
      }
      showMessage(message, 'You’re signed in for this demo. Welcome to FindIt!', false);
      window.setTimeout(function () {
        window.FindIt.navigateWithTransition(returnTo && !returnTo.includes(':') && !returnTo.startsWith('//') ? returnTo : 'browse.html');
      }, 900);
    });
  });
}());
