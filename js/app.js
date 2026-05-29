/* ==========================================================================
   TCB CARD SERVICE SUPPORT CRM - MAIN APPLICATION CONTROLLER
   Handles Auth, Routing, Events, Slide-overs, Modals, Toasts
   ========================================================================== */

// ============================================================
// AUTH MODULE
// ============================================================
const Auth = {
    STORAGE_KEY: 'tcb_current_user',

    users: [
        { id: 'USR001', name: 'Nguyễn Văn A', email: 'customer@tcb.com', password: '123456', role: 'Customer', cif: '87412025', segment: 'Priority', phone: '0901234567' },
        { id: 'USR002', name: 'Trần Minh Hoàng', email: 'staff@tcb.com', password: '123456', role: 'Staff', phone: '0987 654 321' },
        { id: 'USR003', name: 'Lê Thị Phương', email: 'manager@tcb.com', password: '123456', role: 'Manager', phone: '0901 234 567' },
    ],

    login: function(email, password) {
        const user = this.users.find(u => u.email === email && u.password === password);
        if (user) {
            const safeUser = { ...user };
            delete safeUser.password;
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(safeUser));
            return safeUser;
        }
        return null;
    },

    logout: function() { localStorage.removeItem(this.STORAGE_KEY); },

    getCurrentUser: function() {
        const data = localStorage.getItem(this.STORAGE_KEY);
        return data ? JSON.parse(data) : null;
    },

    isLoggedIn: function() { return !!this.getCurrentUser(); }
};

window.Auth = Auth;

// ============================================================
// SLA CONFIG
// ============================================================
const SLA_HOURS = {
    'Priority': {
        'Failed Transaction': 2,
        'Card Lock/Unlock': 1,
        'Card Replacement': 4,
        'Refund Request': 8
    },
    'Standard': {
        'Failed Transaction': 8,
        'Card Lock/Unlock': 4,
        'Card Replacement': 24,
        'Refund Request': 24
    }
};

const SLA_LABELS = {
    'Priority': {
        'Failed Transaction': 'Priority: 2 giờ',
        'Card Lock/Unlock': 'Priority: 1 giờ',
        'Card Replacement': 'Priority: 4 giờ',
        'Refund Request': 'Priority: 8 giờ'
    },
    'Standard': {
        'Failed Transaction': 'Standard: 8 giờ',
        'Card Lock/Unlock': 'Standard: 4 giờ',
        'Card Replacement': 'Standard: 24 giờ',
        'Refund Request': 'Standard: 24 giờ'
    }
};

// ============================================================
// TOAST SYSTEM
// ============================================================
const Toast = {
    show: function(title, message, type = 'success') {
        const iconMap = { success: 'check-circle', error: 'alert-circle', info: 'info' };
        const icon = iconMap[type] || 'info';
        const el = document.createElement('div');
        el.className = `toast toast-${type}`;
        el.innerHTML = `
            <div class="toast-icon"><i data-lucide="${icon}"></i></div>
            <div class="toast-content">
                <div class="toast-title">${title}</div>
                ${message ? `<div class="toast-message">${message}</div>` : ''}
            </div>`;
        const container = document.getElementById('toast-container');
        if (container) {
            container.appendChild(el);
            if (window.lucide) lucide.createIcons({ nameAttr: 'data-lucide' });
            setTimeout(() => {
                el.classList.add('toast-exit');
                setTimeout(() => el.remove(), 300);
            }, 4000);
        }
    }
};

window.Toast = Toast;

// ============================================================
// MAIN APP CONTROLLER
// ============================================================
const App = {
    currentTicketId: null,
    currentFeedbackTicketId: null,
    slaCountdownInterval: null,

    init: function() {
        // Init data layer first
        // window.TCBData.init(); // TCBData.init doesn't exist, DBSeed.init is used in data.js

        // Check auth
        if (Auth.isLoggedIn()) {
            this.showApp();
        } else {
            this.showLogin();
        }

        this.bindGlobalEvents();
    },

    // ============================================================
    // SHOW / HIDE SCREENS
    // ============================================================
    showLogin: function() {
        document.getElementById('login-overlay').classList.remove('hidden');
        document.getElementById('main-app').classList.add('hidden');
        if (window.lucide) lucide.createIcons({ nameAttr: 'data-lucide' });
    },

    showApp: function() {
        const user = Auth.getCurrentUser();
        if (!user) { this.showLogin(); return; }

        document.getElementById('login-overlay').classList.add('hidden');
        document.getElementById('main-app').classList.remove('hidden');

        // Configure UI for role
        this.configureRoleUI(user);

        // Route to default tab
        const defaultTabs = { Customer: 'customer-dashboard', Staff: 'staff-dashboard', Manager: 'manager-dashboard' };
        this.switchTab(defaultTabs[user.role] || 'customer-dashboard');

        if (window.lucide) lucide.createIcons({ nameAttr: 'data-lucide' });

        // Show notifications
        this.loadNotifications(user);
    },

    configureRoleUI: function(user) {
        // Hide all navs then show correct one
        ['nav-customer', 'nav-staff', 'nav-manager'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.style.display = 'none';
        });

        const navMap = { Customer: 'nav-customer', Staff: 'nav-staff', Manager: 'nav-manager' };
        const navEl = document.getElementById(navMap[user.role]);
        if (navEl) navEl.style.display = 'block';

        // Sidebar user info
        const initials = user.name.split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase();
        const setEl = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
        setEl('sidebar-user-name', user.name);
        setEl('sidebar-user-role', user.role === 'Customer' ? 'Khách hàng' : user.role === 'Staff' ? 'Nhân viên CS' : 'Quản lý');
        const sidebarAvatar = document.getElementById('sidebar-avatar');
        if (sidebarAvatar) sidebarAvatar.textContent = initials;

        // Header
        setEl('header-avatar-initials', initials);
        const roleLabels = { Customer: 'Cổng Khách hàng', Staff: 'Nhân viên CS', Manager: 'Quản lý' };
        setEl('header-role-badge', roleLabels[user.role]);

        // Profile dropdown
        setEl('profile-name', user.name);
        setEl('profile-email', user.email);
    },

    // ============================================================
    // TAB ROUTING
    // ============================================================
    switchTab: function(tabName) {
        // Deactivate all
        document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
        document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));

        // Activate target tab
        const target = document.getElementById(`tab-${tabName}`);
        if (target) target.classList.add('active');

        const navItem = document.querySelector(`.nav-item[data-tab="${tabName}"]`);
        if (navItem) navItem.classList.add('active');

        // Scroll top
        const contentBody = document.querySelector('.content-body');
        if (contentBody) contentBody.scrollTop = 0;

        // On mobile, close sidebar
        if (window.innerWidth <= 768) {
            document.getElementById('sidebar')?.classList.remove('open');
        }

        // Init view-specific logic
        DashboardModule.init(tabName);

        // Analytics charts init
        if (tabName === 'manager-dashboard' || tabName === 'manager-reports') {
            setTimeout(() => AnalyticsModule.init(tabName), 100);
        }

        // Queue filter binding
        if (tabName === 'staff-queue') this.bindQueueFilters();
        if (tabName === 'staff-customers') this.bindCustomerFilters();
        if (tabName === 'manager-tickets') this.bindManagerTicketFilters();
        if (tabName === 'manager-audit') {
            document.getElementById('audit-role-filter')?.addEventListener('change', () => DashboardModule.renderAuditLog('mgr-audit-tbody'));
        }
    },

    // ============================================================
    // GLOBAL EVENT BINDINGS
    // ============================================================
    bindGlobalEvents: function() {
        // Login form
        document.getElementById('login-form')?.addEventListener('submit', e => {
            e.preventDefault();
            this.handleLogin();
        });

        // Demo account quick-fill
        document.querySelectorAll('.demo-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.getElementById('login-email').value = btn.dataset.email;
                document.getElementById('login-password').value = btn.dataset.pass;
                this.handleLogin();
            });
        });

        // Toggle password visibility
        document.getElementById('toggle-password')?.addEventListener('click', () => {
            const input = document.getElementById('login-password');
            if (input) input.type = input.type === 'password' ? 'text' : 'password';
        });

        // Logout
        document.getElementById('logout-btn')?.addEventListener('click', e => {
            e.preventDefault();
            Auth.logout();
            this.showLogin();
        });

        // Theme toggle
        document.getElementById('theme-toggle-btn')?.addEventListener('click', () => {
            const html = document.documentElement;
            const newTheme = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
            html.setAttribute('data-theme', newTheme);
            localStorage.setItem('tcb_theme', newTheme);
            // Recreate charts on theme change
            setTimeout(() => {
                const user = Auth.getCurrentUser();
                if (user?.role === 'Manager') {
                    const activeTab = document.querySelector('.tab-content.active')?.id?.replace('tab-', '');
                    if (activeTab) AnalyticsModule.init(activeTab);
                }
            }, 50);
        });

        // Apply saved theme
        const savedTheme = localStorage.getItem('tcb_theme');
        if (savedTheme) document.documentElement.setAttribute('data-theme', savedTheme);

        // Sidebar open/close (mobile)
        document.getElementById('menu-toggle-btn')?.addEventListener('click', () => {
            document.getElementById('sidebar')?.classList.toggle('open');
        });
        document.getElementById('sidebar-close-btn')?.addEventListener('click', () => {
            document.getElementById('sidebar')?.classList.remove('open');
        });

        // Sidebar nav
        document.querySelectorAll('.nav-item[data-tab]').forEach(item => {
            item.querySelector('a')?.addEventListener('click', e => {
                e.preventDefault();
                this.switchTab(item.dataset.tab);
            });
        });

        // Inline tab-switch links
        document.addEventListener('click', e => {
            const link = e.target.closest('.link-tab-switch');
            if (link) { e.preventDefault(); this.switchTab(link.dataset.tabTarget); }
        });

        // Notification dropdown toggle
        document.getElementById('notification-btn')?.addEventListener('click', (e) => {
            e.stopPropagation();
            document.getElementById('notification-dropdown')?.classList.toggle('hidden');
        });

        // Profile dropdown toggle
        document.getElementById('profile-dropdown-btn')?.addEventListener('click', (e) => {
            e.stopPropagation();
            document.getElementById('profile-dropdown')?.classList.toggle('hidden');
        });

        // Close dropdowns on outside click
        document.addEventListener('click', () => {
            document.getElementById('notification-dropdown')?.classList.add('hidden');
            document.getElementById('profile-dropdown')?.classList.add('hidden');
        });

        // Mark all notifications read
        document.getElementById('mark-all-read-btn')?.addEventListener('click', () => {
            document.querySelectorAll('.notif-item.unread').forEach(el => el.classList.remove('unread'));
            const badge = document.getElementById('notif-badge');
            if (badge) badge.textContent = '0';
        });

        // Customer: New Ticket btn on dashboard
        document.getElementById('cust-new-ticket-btn')?.addEventListener('click', () => {
            this.switchTab('customer-new-ticket');
        });

        // Cancel new ticket form
        document.getElementById('cancel-new-ticket-btn')?.addEventListener('click', () => {
            this.switchTab('customer-dashboard');
        });

        // New ticket: SLA preview on issue type change
        document.getElementById('ticket-issue-type')?.addEventListener('change', e => {
            const user = Auth.getCurrentUser();
            const segment = user?.segment || 'Standard';
            const slaEl = document.getElementById('sla-promise-text');
            if (slaEl && e.target.value) {
                const label = SLA_LABELS[segment]?.[e.target.value] || 'Đang xác định SLA...';
                slaEl.textContent = `Khách hàng ${segment}: ${label} kể từ khi yêu cầu được gửi.`;
            } else if (slaEl) {
                slaEl.textContent = 'Chọn loại sự cố để xem thời hạn xử lý.';
            }
        });

        // Upload zone
        const uploadZone = document.getElementById('upload-zone');
        const fileInput = document.getElementById('ticket-evidence');
        if (uploadZone && fileInput) {
            uploadZone.addEventListener('click', e => {
                if (!e.target.closest('#upload-preview')) fileInput.click();
            });
            uploadZone.addEventListener('dragover', e => { e.preventDefault(); uploadZone.classList.add('dragover'); });
            uploadZone.addEventListener('dragleave', () => uploadZone.classList.remove('dragover'));
            uploadZone.addEventListener('drop', e => {
                e.preventDefault();
                uploadZone.classList.remove('dragover');
                if (e.dataTransfer.files[0]) this.handleFileUpload(e.dataTransfer.files[0]);
            });
            fileInput.addEventListener('change', e => {
                if (e.target.files[0]) this.handleFileUpload(e.target.files[0]);
            });
        }
        document.getElementById('remove-file-btn')?.addEventListener('click', e => {
            e.stopPropagation();
            document.getElementById('upload-preview')?.classList.add('hidden');
            if (fileInput) fileInput.value = '';
        });

        // New ticket form submit
        document.getElementById('new-ticket-form')?.addEventListener('submit', e => {
            e.preventDefault();
            this.submitNewTicket();
        });

        // Ticket slide-over: close
        document.getElementById('close-ticket-slideover-btn')?.addEventListener('click', () => this.closeTicketSlideover());
        document.getElementById('ticket-slideover-backdrop')?.addEventListener('click', e => {
            if (e.target.id === 'ticket-slideover-backdrop') this.closeTicketSlideover();
        });

        // Slide-over internal tabs
        document.querySelectorAll('.so-tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.so-tab-btn').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.so-tab-content').forEach(c => c.classList.remove('active'));
                btn.classList.add('active');
                const target = document.getElementById(`so-tab-${btn.dataset.soTab}`);
                if (target) target.classList.add('active');

                if (btn.dataset.soTab === 'ticket-invoice' && this.currentTicketId) {
                    this.renderInvoiceTab(this.currentTicketId);
                }
            });
        });

        // Save ticket status (staff)
        document.getElementById('save-ticket-status-btn')?.addEventListener('click', () => {
            if (this.currentTicketId) this.saveTicketStatus(this.currentTicketId);
        });

        // Chatter form submit
        document.getElementById('chatter-form')?.addEventListener('submit', e => {
            e.preventDefault();
            if (this.currentTicketId) this.submitChatterNote(this.currentTicketId);
        });

        // Invoice form submit
        document.getElementById('invoice-form')?.addEventListener('submit', e => {
            e.preventDefault();
            if (this.currentTicketId) this.createInvoice(this.currentTicketId);
        });

        // Cancel ticket from slide-over
        document.getElementById('so-cancel-ticket-btn')?.addEventListener('click', () => {
            if (this.currentTicketId) {
                this.cancelTicket(this.currentTicketId);
                this.closeTicketSlideover();
            }
        });

        // Feedback from slide-over
        document.getElementById('so-feedback-btn')?.addEventListener('click', () => {
            if (this.currentTicketId) {
                this.openFeedbackModal(this.currentTicketId);
            }
        });

        // Pay invoice from slide-over
        document.getElementById('so-pay-invoice-btn')?.addEventListener('click', () => {
            if (this.currentTicketId) this.payInvoice(this.currentTicketId);
        });

        // Feedback modal
        document.getElementById('close-feedback-modal')?.addEventListener('click', () => this.closeFeedbackModal());
        document.getElementById('cancel-feedback-btn')?.addEventListener('click', () => this.closeFeedbackModal());
        document.getElementById('feedback-modal-backdrop')?.addEventListener('click', e => {
            if (e.target.id === 'feedback-modal-backdrop') this.closeFeedbackModal();
        });

        // Star rating
        document.querySelectorAll('.star').forEach(star => {
            star.addEventListener('click', () => {
                const val = parseInt(star.dataset.val);
                document.getElementById('rating-value').value = val;
                const labels = { 1: 'Rất tệ', 2: 'Tệ', 3: 'Bình thường', 4: 'Tốt', 5: 'Xuất sắc' };
                const labelEl = document.getElementById('rating-label-text');
                if (labelEl) labelEl.textContent = labels[val];
                document.querySelectorAll('.star').forEach((s, i) => {
                    s.classList.toggle('active', i < val);
                });
            });
        });

        // Feedback form submit
        document.getElementById('feedback-form')?.addEventListener('submit', e => {
            e.preventDefault();
            this.submitFeedback();
        });
    },

    // ============================================================
    // LOGIN HANDLER
    // ============================================================
    handleLogin: function() {
        const email = document.getElementById('login-email')?.value.trim();
        const pass = document.getElementById('login-password')?.value;
        const errorEl = document.getElementById('login-error');

        const user = Auth.login(email, pass);
        if (user) {
            errorEl?.classList.add('hidden');
            this.showApp();
        } else {
            errorEl?.classList.remove('hidden');
        }
    },

    // ============================================================
    // FILE UPLOAD (PLACEHOLDER)
    // ============================================================
    handleFileUpload: function(file) {
        const preview = document.getElementById('upload-preview');
        const nameEl = document.getElementById('upload-filename');
        if (preview && nameEl) {
            nameEl.textContent = file.name;
            preview.classList.remove('hidden');
        }
    },

    // ============================================================
    // SUBMIT NEW TICKET
    // ============================================================
    submitNewTicket: function() {
        const user = Auth.getCurrentUser();
        const issueType = document.getElementById('ticket-issue-type').value;
        const amount = document.getElementById('ticket-amount').value || 0;
        const description = document.getElementById('ticket-description').value.trim();
        const fileInput = document.getElementById('ticket-evidence');
        const filename = fileInput?.files[0]?.name || null;

        if (!issueType || !description) {
            Toast.show('Thiếu thông tin', 'Vui lòng điền đầy đủ thông tin yêu cầu.', 'error');
            return;
        }

        const segment = user.segment || 'Standard';
        const slaHours = SLA_HOURS[segment]?.[issueType] || 24;
        const slaDuration = slaHours * 3600 * 1000;

        const ticketId = `TCB-${new Date().getFullYear()}-${String(Math.floor(10000 + Math.random() * 90000)).slice(0, 5)}`;
        const ticket = {
            id: ticketId,
            cif: user.cif,
            customerName: user.name,
            email: user.email,
            phone: user.phone,
            segment: segment,
            issueType: issueType,
            amount: parseFloat(amount),
            description: description,
            evidence: filename,
            status: 'New',
            createdAt: new Date().toISOString(),
            slaDuration: slaDuration,
            notes: [],
            invoiceId: null,
            feedback: null
        };

        const tickets = window.TCBData.getTickets();
        tickets.unshift(ticket);
        window.TCBData.saveTickets(tickets);

        // Audit log
        window.TCBData.addAuditLog({
            user: user.name, role: user.role,
            action: 'Tạo ticket mới', ticketId: ticketId,
            details: `Loại sự cố: ${issueType}`
        });

        // Reset form
        document.getElementById('new-ticket-form').reset();
        document.getElementById('upload-preview')?.classList.add('hidden');
        document.getElementById('sla-promise-text').textContent = 'Chọn loại sự cố để xem thời hạn xử lý.';

        Toast.show('Gửi yêu cầu thành công!', `Mã yêu cầu: ${ticketId}. Chúng tôi sẽ xử lý trong thời gian sớm nhất.`, 'success');
        this.switchTab('customer-my-tickets');
    },

    // ============================================================
    // TICKET SLIDE-OVER
    // ============================================================
    openTicketDetail: function(ticketId, defaultTab) {
        const ticket = window.TCBData.getTickets().find(t => t.id === ticketId);
        if (!ticket) return;

        this.currentTicketId = ticketId;
        const user = Auth.getCurrentUser();
        const dm = window.DashboardModule;

        // Header
        const setEl = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
        const setHtml = (id, val) => { const el = document.getElementById(id); if (el) el.innerHTML = val; };

        setEl('so-ticket-id', ticket.id);
        setHtml('so-ticket-status-badge', `<span class="badge ${dm.getStatusBadgeClass(ticket.status)}">${dm.getStatusLabel(ticket.status)}</span>`);
        setEl('so-ticket-customer', ticket.customerName);

        const segBadge = document.getElementById('so-ticket-segment');
        if (segBadge) {
            segBadge.className = `badge ${ticket.segment === 'Priority' ? 'badge-priority' : 'badge-standard'}`;
            segBadge.textContent = ticket.segment;
        }

        // Info tab
        setEl('so-issue-type', dm.getIssueTypeLabel(ticket.issueType));
        setEl('so-amount', ticket.amount > 0 ? dm.formatCurrency(ticket.amount) : '—');
        setEl('so-created-at', dm.formatDate(ticket.createdAt));

        const deadline = dm.getSLADeadline(ticket);
        setEl('so-sla-deadline', deadline.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }));

        setEl('so-description', ticket.description);
        setEl('so-dept', ticket.dept || 'Card Service Department');

        const evidenceEl = document.getElementById('so-evidence');
        if (evidenceEl) evidenceEl.textContent = ticket.evidence || 'Chưa đính kèm';

        // SLA Countdown
        this.startSLACountdown(ticket);

        // Staff actions
        const staffActionsBox = document.getElementById('staff-ticket-actions');
        if (staffActionsBox) {
            staffActionsBox.style.display = (user.role === 'Staff' || user.role === 'Manager') ? 'block' : 'none';
            if (user.role === 'Staff' || user.role === 'Manager') {
                const statusSel = document.getElementById('update-status-select');
                if (statusSel) statusSel.value = ticket.status;
                const deptSel = document.getElementById('assign-dept-select');
                if (deptSel) deptSel.value = ticket.dept || 'Card Service Department';
            }
        }

        // Customer footer actions
        const cancelBtn = document.getElementById('so-cancel-ticket-btn');
        const feedbackBtn = document.getElementById('so-feedback-btn');
        const payBtn = document.getElementById('so-pay-invoice-btn');

        if (cancelBtn) cancelBtn.classList.add('hidden');
        if (feedbackBtn) feedbackBtn.classList.add('hidden');
        if (payBtn) payBtn.classList.add('hidden');

        if (user.role === 'Customer') {
            if (ticket.status === 'New' && cancelBtn) cancelBtn.classList.remove('hidden');
            if (ticket.status === 'Resolved' && !ticket.feedback && feedbackBtn) feedbackBtn.classList.remove('hidden');
            if (ticket.invoiceId) {
                const inv = window.TCBData.getInvoices().find(i => i.id === ticket.invoiceId);
                if (inv && inv.status !== 'Đã thanh toán' && payBtn) payBtn.classList.remove('hidden');
            }
        }

        // Feedback display
        const feedbackSection = document.getElementById('so-feedback-section');
        if (feedbackSection) {
            if (ticket.feedback) {
                feedbackSection.style.display = 'block';
                const stars = '★'.repeat(ticket.feedback.rating) + '☆'.repeat(5 - ticket.feedback.rating);
                feedbackSection.querySelector('#so-feedback-content').innerHTML = `
                    <div class="feedback-display-stars">${stars}</div>
                    <p class="feedback-display-comment">"${ticket.feedback.comment || 'Không có bình luận'}"</p>
                    <p class="feedback-date">Đánh giá lúc: ${dm.formatDate(ticket.feedback.date)}</p>
                `;
            } else {
                feedbackSection.style.display = 'none';
            }
        }

        // Load chatter
        this.renderChatter(ticket);

        // Invoice tab
        this.renderInvoiceTab(ticketId);

        // Reset to first tab (or specified)
        document.querySelectorAll('.so-tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.so-tab-content').forEach(c => c.classList.remove('active'));
        const targetTab = defaultTab || 'ticket-info';
        const activeTabBtn = document.querySelector(`.so-tab-btn[data-so-tab="${targetTab}"]`);
        const activeTabContent = document.getElementById(`so-tab-${targetTab}`);
        if (activeTabBtn) activeTabBtn.classList.add('active');
        if (activeTabContent) activeTabContent.classList.add('active');

        // Show slideover
        document.getElementById('ticket-slideover-backdrop')?.classList.remove('hidden');
        if (window.lucide) lucide.createIcons({ nameAttr: 'data-lucide' });
    },

    closeTicketSlideover: function() {
        document.getElementById('ticket-slideover-backdrop')?.classList.add('hidden');
        this.currentTicketId = null;
        if (this.slaCountdownInterval) clearInterval(this.slaCountdownInterval);
    },

    startSLACountdown: function(ticket) {
        if (this.slaCountdownInterval) clearInterval(this.slaCountdownInterval);
        const el = document.getElementById('so-sla-countdown');
        if (!el) return;
        const dm = window.DashboardModule;

        const update = () => {
            if (!['New', 'In Progress', 'Pending Approval'].includes(ticket.status)) {
                el.className = 'sla-timer-badge breached';
                el.textContent = ticket.status === 'Resolved' ? 'Đã hoàn thành' : 'Không áp dụng';
                clearInterval(this.slaCountdownInterval);
                return;
            }
            const ms = dm.getSLARemainingMs(ticket);
            el.className = 'sla-timer-badge';
            el.textContent = dm.formatSLACountdown(ms);
            if (ms <= 0) el.classList.add('breached');
            else if (ms <= 3600000) el.classList.add('danger');
            else if (ms <= 7200000) el.classList.add('warning');
        };
        update();
        this.slaCountdownInterval = setInterval(update, 1000);
    },

    // ============================================================
    // SAVE TICKET STATUS (STAFF)
    // ============================================================
    saveTicketStatus: function(ticketId) {
        const tickets = window.TCBData.getTickets();
        const idx = tickets.findIndex(t => t.id === ticketId);
        if (idx === -1) return;

        const newStatus = document.getElementById('update-status-select')?.value;
        const newDept = document.getElementById('assign-dept-select')?.value;
        const user = Auth.getCurrentUser();

        const oldStatus = tickets[idx].status;
        tickets[idx].status = newStatus || oldStatus;
        tickets[idx].dept = newDept || tickets[idx].dept;
        window.TCBData.saveTickets(tickets);

        // Audit
        window.TCBData.addAuditLog({
            user: user.name, role: user.role,
            action: `Cập nhật trạng thái ticket`,
            ticketId: ticketId,
            details: `${oldStatus} → ${newStatus}; Chuyển tiếp: ${newDept}`
        });

        // Notification for customer
        window.TCBData.addNotification({
            message: `Ticket ${ticketId} đã chuyển sang trạng thái: ${newStatus}`,
            type: newStatus === 'Resolved' ? 'success' : 'info',
            ticketId: ticketId,
            forCif: tickets[idx].cif
        });

        Toast.show('Đã cập nhật', `Ticket ${ticketId}: ${oldStatus} → ${newStatus}`, 'success');
        this.closeTicketSlideover();

        // Refresh current view
        const activeTab = document.querySelector('.tab-content.active')?.id?.replace('tab-', '');
        if (activeTab) DashboardModule.init(activeTab);
    },

    // ============================================================
    // CANCEL TICKET
    // ============================================================
    cancelTicket: function(ticketId) {
        const tickets = window.TCBData.getTickets();
        const idx = tickets.findIndex(t => t.id === ticketId);
        if (idx === -1 || tickets[idx].status !== 'New') {
            Toast.show('Không thể hủy', 'Chỉ có thể hủy yêu cầu khi trạng thái là "Mới".', 'error');
            return;
        }
        const user = Auth.getCurrentUser();
        tickets[idx].status = 'Cancelled';
        window.TCBData.saveTickets(tickets);

        window.TCBData.addAuditLog({
            user: user.name, role: user.role,
            action: 'Khách hàng hủy ticket', ticketId: ticketId,
            details: 'Khách hàng chủ động hủy yêu cầu'
        });

        Toast.show('Đã hủy yêu cầu', `Ticket ${ticketId} đã được hủy thành công.`, 'info');
        DashboardModule.renderMyTickets();
    },

    // ============================================================
    // CHATTER NOTES
    // ============================================================
    renderChatter: function(ticket) {
        const container = document.getElementById('chatter-messages');
        if (!container) return;

        const notes = ticket.notes || [];
        if (notes.length === 0) {
            container.innerHTML = `<div class="chatter-empty">Chưa có ghi chú nào. Hãy để lại ghi chú đầu tiên!</div>`;
            return;
        }

        container.innerHTML = notes.map(note => {
            const roleClass = note.role === 'Customer' ? 'customer' : note.role === 'Manager' ? 'manager' : 'staff';
            const roleLabel = note.role === 'Customer' ? 'Khách hàng' : note.role === 'Manager' ? 'Quản lý' : 'Nhân viên CS';
            return `<div class="chatter-message">
                <div class="chatter-avatar ${roleClass}">${note.author.split(' ').map(p=>p[0]).join('').slice(0,2).toUpperCase()}</div>
                <div class="chatter-bubble">
                    <div class="chatter-meta">
                        <span class="chatter-name">${note.author}</span>
                        <span class="chatter-role-tag ${roleClass}">${roleLabel}</span>
                        <span class="chatter-time">${window.DashboardModule.formatDate(note.time)}</span>
                    </div>
                    <div class="chatter-text">${note.message}</div>
                </div>
            </div>`;
        }).join('');
    },

    submitChatterNote: function(ticketId) {
        const input = document.getElementById('chatter-input');
        const message = input?.value.trim();
        if (!message) return;

        const user = Auth.getCurrentUser();
        const tickets = window.TCBData.getTickets();
        const idx = tickets.findIndex(t => t.id === ticketId);
        if (idx === -1) return;

        if (!tickets[idx].notes) tickets[idx].notes = [];
        const note = { author: user.name, role: user.role, message: message, time: new Date().toISOString() };
        tickets[idx].notes.push(note);
        window.TCBData.saveTickets(tickets);

        window.TCBData.addAuditLog({
            user: user.name, role: user.role,
            action: 'Thêm ghi chú nội bộ', ticketId: ticketId,
            details: message.slice(0, 60) + (message.length > 60 ? '...' : '')
        });

        input.value = '';
        this.renderChatter(tickets[idx]);
        Toast.show('Đã gửi ghi chú', '', 'success');
    },

    // ============================================================
    // INVOICE
    // ============================================================
    renderInvoiceTab: function(ticketId) {
        const ticket = window.TCBData.getTickets().find(t => t.id === ticketId);
        if (!ticket) return;
        const user = Auth.getCurrentUser();

        const displayArea = document.getElementById('invoice-display-area');
        const createArea = document.getElementById('create-invoice-area');

        if (ticket.invoiceId) {
            const invoice = window.TCBData.getInvoices().find(inv => inv.id === ticket.invoiceId);
            if (invoice && displayArea) {
                displayArea.innerHTML = `
                    <h3 class="inner-section-title">Hóa đơn dịch vụ</h3>
                    <div class="invoice-detail-box">
                        <div class="invoice-detail-row">
                            <span class="invoice-detail-label">Mã hóa đơn</span>
                            <span class="invoice-detail-value">${invoice.id}</span>
                        </div>
                        <div class="invoice-detail-row">
                            <span class="invoice-detail-label">Loại phí</span>
                            <span class="invoice-detail-value">${invoice.feeType}</span>
                        </div>
                        <div class="invoice-detail-row">
                            <span class="invoice-detail-label">Ngày lập</span>
                            <span class="invoice-detail-value">${window.DashboardModule.formatDate(invoice.createdAt)}</span>
                        </div>
                        <div class="invoice-detail-row invoice-total">
                            <span class="invoice-detail-label">Số tiền</span>
                            <span class="invoice-detail-value">${window.DashboardModule.formatCurrency(invoice.amount)}</span>
                        </div>
                        <div class="invoice-detail-row">
                            <span class="invoice-detail-label">Trạng thái</span>
                            <span class="invoice-detail-value">
                                ${invoice.status === 'Đã thanh toán'
                                    ? `<span class="invoice-status-paid"><i data-lucide="check-circle"></i> Đã thanh toán</span>`
                                    : `<span class="badge badge-pending">Chờ thanh toán</span>`}
                            </span>
                        </div>
                    </div>`;
                if (window.lucide) lucide.createIcons({ nameAttr: 'data-lucide' });
            }
            if (createArea) createArea.style.display = 'none';
        } else {
            if (displayArea) displayArea.innerHTML = `<p style="color:var(--text-muted);font-size:0.85rem;margin-bottom:16px;">Chưa có hóa đơn nào được lập cho ticket này.</p>`;
            if (createArea) createArea.style.display = (user.role === 'Staff' || user.role === 'Manager') ? 'block' : 'none';
        }
    },

    createInvoice: function(ticketId) {
        const ticket = window.TCBData.getTickets().find(t => t.id === ticketId);
        if (!ticket) return;
        const user = Auth.getCurrentUser();

        const feeType = document.getElementById('invoice-fee-type').value;
        const amount = parseFloat(document.getElementById('invoice-amount').value);
        if (!feeType || isNaN(amount)) { Toast.show('Lỗi', 'Vui lòng điền đầy đủ thông tin hóa đơn.', 'error'); return; }

        const invId = `INV-${Date.now()}`;
        const invoice = {
            id: invId,
            ticketId: ticketId,
            customerName: ticket.customerName,
            feeType: feeType,
            amount: amount,
            status: 'Chờ thanh toán',
            createdAt: new Date().toISOString()
        };

        const invoices = window.TCBData.getInvoices();
        invoices.unshift(invoice);
        window.TCBData.saveInvoices(invoices);

        // Link to ticket
        const tickets = window.TCBData.getTickets();
        const idx = tickets.findIndex(t => t.id === ticketId);
        if (idx > -1) { tickets[idx].invoiceId = invId; window.TCBData.saveTickets(tickets); }

        window.TCBData.addAuditLog({
            user: user.name, role: user.role,
            action: 'Lập hóa đơn dịch vụ', ticketId: ticketId,
            details: `${feeType}: ${window.DashboardModule.formatCurrency(amount)}`
        });

        Toast.show('Đã lập hóa đơn', `${feeType}: ${window.DashboardModule.formatCurrency(amount)}`, 'success');
        this.renderInvoiceTab(ticketId);
    },

    payInvoice: function(ticketId) {
        const ticket = window.TCBData.getTickets().find(t => t.id === ticketId);
        if (!ticket?.invoiceId) return;
        const user = Auth.getCurrentUser();

        const invoices = window.TCBData.getInvoices();
        const idx = invoices.findIndex(inv => inv.id === ticket.invoiceId);
        if (idx === -1) return;

        invoices[idx].status = 'Đã thanh toán';
        invoices[idx].paidAt = new Date().toISOString();
        window.TCBData.saveInvoices(invoices);

        window.TCBData.addAuditLog({
            user: user.name, role: user.role,
            action: 'Thanh toán hóa đơn', ticketId: ticketId,
            details: `HĐ: ${ticket.invoiceId} - ${invoices[idx].feeType}`
        });

        Toast.show('Thanh toán thành công!', `Hóa đơn ${ticket.invoiceId} đã được thanh toán.`, 'success');
        document.getElementById('so-pay-invoice-btn')?.classList.add('hidden');
        this.renderInvoiceTab(ticketId);
        this.openTicketDetail(ticketId, 'ticket-invoice');
    },

    // ============================================================
    // FEEDBACK MODAL
    // ============================================================
    openFeedbackModal: function(ticketId) {
        this.currentFeedbackTicketId = ticketId;
        document.getElementById('feedback-ticket-id').textContent = ticketId;

        // Reset stars
        document.getElementById('rating-value').value = '0';
        document.getElementById('rating-label-text').textContent = 'Chọn số sao đánh giá';
        document.querySelectorAll('.star').forEach(s => s.classList.remove('active'));
        const commentEl = document.getElementById('feedback-comment');
        if (commentEl) commentEl.value = '';

        document.getElementById('feedback-modal-backdrop')?.classList.remove('hidden');
    },

    closeFeedbackModal: function() {
        document.getElementById('feedback-modal-backdrop')?.classList.add('hidden');
        this.currentFeedbackTicketId = null;
    },

    submitFeedback: function() {
        const rating = parseInt(document.getElementById('rating-value').value);
        if (!rating || rating < 1) { Toast.show('Thiếu đánh giá', 'Vui lòng chọn số sao.', 'error'); return; }

        const comment = document.getElementById('feedback-comment').value.trim();
        const ticketId = this.currentFeedbackTicketId;
        const user = Auth.getCurrentUser();

        const tickets = window.TCBData.getTickets();
        const idx = tickets.findIndex(t => t.id === ticketId);
        if (idx === -1) return;

        tickets[idx].feedback = { rating, comment, date: new Date().toISOString() };
        window.TCBData.saveTickets(tickets);

        window.TCBData.addAuditLog({
            user: user.name, role: user.role,
            action: 'Gửi đánh giá phản hồi', ticketId: ticketId,
            details: `Rating: ${rating}/5 - ${comment || 'Không có bình luận'}`
        });

        // Feedback to global list
        const feedbacks = JSON.parse(localStorage.getItem('tcb_feedbacks') || '[]');
        feedbacks.push({ ticketId, cif: user.cif, rating, comment, date: new Date().toISOString() });
        localStorage.setItem('tcb_feedbacks', JSON.stringify(feedbacks));

        Toast.show('Cảm ơn bạn!', `Đánh giá ${rating} sao đã được ghi nhận. Chúng tôi sẽ cải thiện dịch vụ tốt hơn!`, 'success');
        this.closeFeedbackModal();
        this.closeTicketSlideover();
        DashboardModule.renderMyTickets();
    },

    // ============================================================
    // NOTIFICATIONS
    // ============================================================
    loadNotifications: function(user) {
        const allNotifs = window.TCBData.getNotifications();
        const relevant = user.role === 'Customer'
            ? allNotifs.filter(n => n.forCif === user.cif)
            : allNotifs.filter(n => !n.forCif).slice(0, 10);

        const unreadCount = relevant.filter(n => !n.read).length;
        const badge = document.getElementById('notif-badge');
        if (badge) badge.textContent = unreadCount;

        const list = document.getElementById('notif-list');
        if (!list) return;

        if (relevant.length === 0) {
            list.innerHTML = `<div class="notif-empty">Không có thông báo mới</div>`;
            return;
        }

        const iconMap = { success: 'check-circle', info: 'info', warning: 'alert-circle' };
        list.innerHTML = relevant.slice(0, 8).map(n => `
            <div class="notif-item ${n.read ? '' : 'unread'}">
                <div class="notif-icon notif-${n.type || 'info'}"><i data-lucide="${iconMap[n.type] || 'bell'}"></i></div>
                <div class="notif-content">
                    <p>${n.message}</p>
                    <span class="notif-time">${n.time ? window.DashboardModule.formatDateShort(n.time) : 'Vừa xong'}</span>
                </div>
            </div>
        `).join('');
        if (window.lucide) lucide.createIcons({ nameAttr: 'data-lucide' });
    },

    // ============================================================
    // CUSTOMER TICKETS (from Staff Customer view)
    // ============================================================
    showCustomerTickets: function(cif, name) {
        const tickets = window.TCBData.getTickets().filter(t => t.cif === cif);
        Toast.show(`Khách hàng: ${name}`, `Tổng ${tickets.length} yêu cầu. Xem chi tiết trong hàng đợi.`, 'info');
        // Switch to queue filtered by this customer
        this.switchTab('staff-queue');
    },

    // ============================================================
    // FILTER BINDINGS
    // ============================================================
    bindQueueFilters: function() {
        const statusSel = document.getElementById('queue-status-filter');
        const segSel = document.getElementById('queue-segment-filter');
        if (statusSel) statusSel.addEventListener('change', () => DashboardModule.renderStaffQueue());
        if (segSel) segSel.addEventListener('change', () => DashboardModule.renderStaffQueue());
    },

    bindCustomerFilters: function() {
        const segSel = document.getElementById('cust-filter-segment');
        const searchInput = document.getElementById('cust-filter-search');
        if (segSel) segSel.addEventListener('change', () => DashboardModule.renderStaffCustomers());
        if (searchInput) searchInput.addEventListener('input', () => DashboardModule.renderStaffCustomers());
    },

    bindManagerTicketFilters: function() {
        const statusSel = document.getElementById('mgr-ticket-status-filter');
        if (statusSel) statusSel.addEventListener('change', () => DashboardModule.renderManagerTickets());
    }
};

window.App = App;

// ============================================================
// BOOT
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});
