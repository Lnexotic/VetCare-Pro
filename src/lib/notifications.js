// notifications.js - Sistema de notificaciones

const NOTIFICATION_DURATION = 3000;

const Notifications = {
    container: null,

    init() {
        this.container = document.getElementById('notificationContainer');
        if (!this.container) {
            this.container = document.createElement('div');
            this.container.id = 'notificationContainer';
            this.container.className = 'fixed top-4 right-4 z-50 space-y-3';
            this.container.setAttribute('role', 'status');
            this.container.setAttribute('aria-live', 'polite');
            document.body.appendChild(this.container);
        }
    },

    show(type, message) {
        if (!this.container) this.init();

        const types = {
            'success': { color: 'bg-green-500', icon: 'fa-check-circle' },
            'error': { color: 'bg-red-500', icon: 'fa-times-circle' },
            'warning': { color: 'bg-yellow-500', icon: 'fa-exclamation-triangle' },
            'info': { color: 'bg-blue-500', icon: 'fa-info-circle' }
        };

        const config = types[type] || types.info;

        const notif = document.createElement('div');
        notif.className = `${config.color} text-white px-6 py-4 rounded-lg shadow-lg animate-slide-down`;
        notif.setAttribute('role', 'alert');
        notif.innerHTML = `
      <div class="flex items-center gap-3">
        <i class="fas ${config.icon} text-2xl" aria-hidden="true"></i>
        <span class="font-semibold">${this.escapeHTML(message)}</span>
      </div>
    `;

        this.container.appendChild(notif);

        setTimeout(() => {
            notif.classList.remove('animate-slide-down');
            notif.classList.add('animate-slide-up');
            setTimeout(() => notif.remove(), 300);
        }, NOTIFICATION_DURATION);
    },

    escapeHTML(str) {
        if (!str) return '';
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }
};

const SaveIndicator = {
    element: null,
    timeout: null,

    init() {
        this.element = document.getElementById('saveIndicator');
        if (!this.element) {
            this.element = document.createElement('div');
            this.element.id = 'saveIndicator';
            this.element.className = 'fixed bottom-8 right-8 z-50 hidden';
            this.element.innerHTML = `
        <div class="bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg flex items-center gap-3">
          <i class="fas fa-check-circle text-2xl animate-checkmark" aria-hidden="true"></i>
          <span class="font-semibold">Cambios guardados</span>
        </div>
      `;
            document.body.appendChild(this.element);
        }
    },

    show() {
        if (!this.element) this.init();

        if (this.timeout) clearTimeout(this.timeout);

        this.element.classList.remove('hidden');
        this.element.classList.add('animate-fade-in');

        this.timeout = setTimeout(() => {
            this.element.classList.add('animate-fade-out');
            setTimeout(() => {
                this.element.classList.add('hidden');
                this.element.classList.remove('animate-fade-in', 'animate-fade-out');
            }, 300);
        }, 2000);
    }
};

export { Notifications, SaveIndicator };
