(() => {
    const form = document.getElementById('inquiry-form');
    if (!form) return;

    const status = form.querySelector('.form-status');
    const submit = form.querySelector('.form-submit');
    const submitLabel = submit.textContent;
    const typeBoxes = [...form.querySelectorAll('input[name="project_type"]')];
    const PLACEHOLDER_KEY = 'YOUR_WEB3FORMS_ACCESS_KEY';
    const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    // One entry per validated field: where the error shows, which control
    // gets the red state and focus, and the rule that produces the message.
    const fields = [
        {
            control: form.querySelector('#f-name'),
            error: form.querySelector('#e-name'),
            check: (el) => (el.value.trim() ? '' : 'Enter your name.')
        },
        {
            control: form.querySelector('#f-email'),
            error: form.querySelector('#e-email'),
            check: (el) => {
                const v = el.value.trim();
                if (!v) return 'Enter your email so I can reply.';
                return EMAIL.test(v) ? '' : 'Enter an email like name@example.com.';
            }
        },
        {
            control: form.querySelector('#f-types'),
            focus: typeBoxes[0],
            error: form.querySelector('#e-types'),
            check: () => (typeBoxes.some((b) => b.checked) ? '' : 'Choose at least one project type.')
        },
        {
            control: form.querySelector('#f-about'),
            error: form.querySelector('#e-about'),
            check: (el) => (el.value.trim() ? '' : 'Tell me a little about the project.')
        }
    ];

    const show = (field, message) => {
        field.error.textContent = message;
        field.error.hidden = !message;
        if (message) field.control.setAttribute('aria-invalid', 'true');
        else field.control.removeAttribute('aria-invalid');
    };

    const validate = (field) => {
        const message = field.check(field.control);
        show(field, message);
        return !message;
    };

    // Reward early, punish late: an error appears when you leave a field, and
    // disappears the moment the value becomes valid while you fix it.
    fields.forEach((field) => {
        const targets = field.control.matches('fieldset')
            ? typeBoxes
            : [field.control];
        targets.forEach((el) => {
            el.addEventListener('blur', () => {
                // For the checkbox group, wait until focus leaves the whole group.
                if (field.control.matches('fieldset')) {
                    requestAnimationFrame(() => {
                        if (!field.control.contains(document.activeElement)) validate(field);
                    });
                } else {
                    validate(field);
                }
            });
            el.addEventListener(field.control.matches('fieldset') ? 'change' : 'input', () => {
                if (!field.error.hidden) validate(field);
            });
        });
    });

    const say = (text, kind) => {
        status.className = 'form-status' + (kind ? ' is-' + kind : '');
        status.textContent = text;
        status.hidden = false;
    };

    const sayWithEmail = (text) => {
        say(text + ' ', 'error');
        const link = document.createElement('a');
        link.href = 'mailto:petrahelebrantova@email.cz';
        link.textContent = 'petrahelebrantova@email.cz';
        status.appendChild(link);
    };

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        status.hidden = true;

        const results = fields.map((field) => validate(field));
        if (results.includes(false)) {
            const first = fields[results.indexOf(false)];
            (first.focus || first.control).focus();
            return;
        }

        const data = new FormData(form);
        if (data.get('access_key') === PLACEHOLDER_KEY) {
            sayWithEmail('This form is not connected yet. Please email me directly:');
            return;
        }

        const body = Object.fromEntries(data);
        body.project_type = data.getAll('project_type').join(', ');

        submit.disabled = true;
        submit.textContent = 'Sending...';
        form.setAttribute('aria-busy', 'true');
        try {
            const res = await fetch(form.action, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify(body)
            });
            const json = await res.json();
            if (!json.success) throw new Error(json.message);
            // Leave the focused field first, while its value is still valid,
            // so the blur check cannot flag the emptied form afterwards.
            if (form.contains(document.activeElement)) document.activeElement.blur();
            form.reset();
            fields.forEach((field) => show(field, ''));
            say('Thank you. Your message has been sent, and I will reply by email.', 'success');
            status.focus();
        } catch (err) {
            // Everything the visitor typed stays in the form so nothing is lost.
            sayWithEmail('Something went wrong, and your message was not sent. Please try again, or email me at');
            status.focus();
        } finally {
            submit.disabled = false;
            submit.textContent = submitLabel;
            form.removeAttribute('aria-busy');
        }
    });
})();
