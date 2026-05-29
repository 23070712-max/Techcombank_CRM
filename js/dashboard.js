/* ==========================================================================
   TCB CARD SERVICE SUPPORT CRM - DASHBOARD MODULE
   Handles rendering for all role-based views and SLA timers
   ========================================================================== */

const DashboardModule = {
    slaIntervals: {},

    init: function(tabName) {
        const role = window.Auth?.getCurrentUser()?.role;
        if (!role) return;

        if (role === 'Customer') {
            this.initCustomer(tabName);
        } else if (role === 'Staff') {
            this.initStaff(tabName);
        } else if (role === 'Manager') {
            this.initManager(tabName);
        }
    },

    // ============================================================
    // HELPERS
    // ============================================================
    getStatusBadgeClass: function(status) {
        const map = {
            'New': 'badge-new',
            'In Progress': 'badge-inprogress',
            'Pending Approval': 'badge-pending',
            'Resolved': 'badge-resolved',
            'Cancelled': 'badge-cancelled',
            'Invalid': 'badge-invalid'
        };
        return map[status] || 'badge-new';
    },

    getStatusLabel: function(status) {
        const map = {
            'New': 'Mới',
            'In Progress': 'Đang xử lý',
            'Pending Approval': 'Chờ duyệt',
            'Resolved': 'Đã giải quyết',
            'Cancelled': 'Đã hủy',
            'Invalid': 'Không hợp lệ'
        };
        return map[status] || status;
    },

    getIssueTypeLabel: function(type) {
        const map = {
            'Failed Transaction': 'Giao dịch thất bại',
            'Card Lock/Unlock': 'Khóa/Mở khóa thẻ',
            'Card Replacement': 'Cấp lại thẻ',
            'Refund Request': 'Yêu cầu hoàn tiền'
        };
        return map[type] || type;
    },

    formatDate: function(iso) {
        if (!iso) return '-';
        const d = new Date(iso);
        return d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    },

    formatDateShort: function(iso) {
        if (!iso) return '-';
        const d = new Date(iso);
        return d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    },

    formatCurrency: function(amount) {
        if (!amount) return '0 VND';
        return parseInt(amount).toLocaleString('vi-VN') + ' VND';
    },

    getSLADeadline: function(ticket) {
        return new Date(new Date(ticket.createdAt).getTime() + ticket.slaDuration);
    },

    getSLARemainingMs: function(ticket) {
        const deadline = this.getSLADeadline(ticket);
        return deadline - new Date();
    },

    formatSLACountdown: function(ms) {
        if (ms <= 0) return 'Đã vi phạm SLA';
        const h = Math.floor(ms / 3600000);
        const m = Math.floor((ms % 3600000) / 60000);
        const s = Math.floor((ms % 60000) / 1000);
        return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    },

    startSLATimer: function(elementId, ticket) {
        if (this.slaIntervals[elementId]) clearInterval(this.slaIntervals[elementId]);
        const el = document.getElementById(elementId);
        if (!el) return;

        const update = () => {
            const remaining = this.getSLARemainingMs(ticket);
            const text = this.formatSLACountdown(remaining);
            el.textContent = text;

            el.classList.remove('warning', 'danger', 'breached');
            if (remaining <= 0) el.classList.add('breached');
            else if (remaining <= 60 * 60 * 1000) el.classList.add('danger');
            else if (remaining <= 2 * 60 * 60 * 1000) el.classList.add('warning');
        };
        update();
        this.slaIntervals[elementId] = setInterval(update, 1000);
    },

    renderSLABadge: function(ticket, timerClass) {
        const isActive = ['New', 'In Progress', 'Pending Approval'].includes(ticket.status);
        if (!isActive) {
            const label = ticket.status === 'Resolved' ? 'Đã hoàn thành' : 'Không áp dụng';
            return `<span class="sla-timer-badge breached">${label}</span>`;
        }
        const remaining = this.getSLARemainingMs(ticket);
        let cls = '';
        if (remaining <= 0) cls = 'breached';
        else if (remaining <= 3600000) cls = 'danger';
        else if (remaining <= 7200000) cls = 'warning';
        return `<span class="sla-timer-badge ${cls} ${timerClass || ''}">${this.formatSLACountdown(remaining)}</span>`;
    },

    // ============================================================
    // CUSTOMER VIEWS
    // ============================================================
    initCustomer: function(tabName) {
        const tab = tabName || 'customer-dashboard';
        if (tab === 'customer-dashboard') this.renderCustomerDashboard();
        else if (tab === 'customer-my-tickets') this.renderMyTickets();
    },

    renderCustomerDashboard: function() {
        const user = window.Auth.getCurrentUser();
        if (!user) return;

        const nameEl = document.getElementById('cust-greeting-name');
        if (nameEl) nameEl.textContent = user.name;

        const all = window.TCBData.getTickets().filter(t => t.cif === user.cif);
        const pending = all.filter(t => ['New', 'In Progress', 'Pending Approval'].includes(t.status));
        const resolved = all.filter(t => t.status === 'Resolved');

        const setEl = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
        setEl('cust-stat-total', all.length);
        setEl('cust-stat-pending', pending.length);
        setEl('cust-stat-resolved', resolved.length);

        const container = document.getElementById('cust-dashboard-tickets');
        if (container) {
            if (all.length === 0) {
                container.innerHTML = `<p style="text-align:center;color:var(--text-muted);padding:20px;font-size:0.85rem;">Bạn chưa có yêu cầu nào. <a href="#" class="text-red link-tab-switch" data-tab-target="customer-new-ticket">Tạo yêu cầu mới ngay!</a></p>`;
            } else {
                container.innerHTML = all.slice(0, 5).map(t => `
                    <div class="ticket-list-item" data-ticket-id="${t.id}" onclick="window.App.openTicketDetail('${t.id}')">
                        <span class="tli-id">${t.id}</span>
                        <span class="tli-issue">${this.getIssueTypeLabel(t.issueType)}</span>
                        <span class="badge ${this.getStatusBadgeClass(t.status)}">${this.getStatusLabel(t.status)}</span>
                        <span class="tli-date">${this.formatDateShort(t.createdAt)}</span>
                    </div>
                `).join('');
            }
            // Re-attach links
            container.querySelectorAll('.link-tab-switch').forEach(el => {
                el.addEventListener('click', e => { e.preventDefault(); window.App.switchTab(el.dataset.tabTarget); });
            });
            if (window.lucide) lucide.createIcons({ nameAttr: 'data-lucide' });
        }
    },

    renderMyTickets: function() {
        const user = window.Auth.getCurrentUser();
        const all = window.TCBData.getTickets().filter(t => t.cif === user.cif);
        const container = document.getElementById('my-tickets-list');
        if (!container) return;

        if (all.length === 0) {
            container.innerHTML = `<div class="card"><div class="card-body" style="text-align:center;padding:40px;">
                <p style="color:var(--text-secondary);margin-bottom:16px;">Bạn chưa có yêu cầu hỗ trợ nào.</p>
                <button class="btn btn-primary" onclick="window.App.switchTab('customer-new-ticket')"><i data-lucide="plus"></i> Tạo yêu cầu mới</button>
            </div></div>`;
            if (window.lucide) lucide.createIcons({ nameAttr: 'data-lucide' });
            return;
        }

        container.innerHTML = all.map(t => {
            const isActive = ['New', 'In Progress', 'Pending Approval'].includes(t.status);
            const canFeedback = t.status === 'Resolved' && !t.feedback;
            const canCancel = t.status === 'New';
            const isPriority = t.segment === 'Priority';
            const invoice = t.invoiceId ? window.TCBData.getInvoices().find(inv => inv.id === t.invoiceId) : null;
            const hasUnpaidInvoice = invoice && invoice.status !== 'Đã thanh toán';

            return `<div class="ticket-card ${isPriority ? 'priority-card' : ''}" >
                <div class="ticket-card-header">
                    <span class="ticket-card-id">${t.id}</span>
                    <div class="ticket-card-badges">
                        <span class="badge ${isPriority ? 'badge-priority' : 'badge-standard'}">${t.segment}</span>
                        <span class="badge ${this.getStatusBadgeClass(t.status)}">${this.getStatusLabel(t.status)}</span>
                    </div>
                </div>
                <div class="ticket-card-body">
                    <p class="ticket-card-issue">${this.getIssueTypeLabel(t.issueType)}</p>
                    <p class="ticket-card-desc">${t.description.slice(0, 100)}${t.description.length > 100 ? '...' : ''}</p>
                </div>
                <div class="ticket-card-footer">
                    <div>
                        <span class="ticket-card-meta">Tạo lúc: ${this.formatDate(t.createdAt)}</span>
                        ${isActive ? `&nbsp;|&nbsp;SLA: ${this.renderSLABadge(t)}` : ''}
                        ${t.feedback ? `<span style="font-size:0.75rem;color:#F59E0B;margin-left:8px;">${'★'.repeat(t.feedback.rating)}${'☆'.repeat(5-t.feedback.rating)}</span>` : ''}
                    </div>
                    <div class="ticket-card-actions">
                        ${hasUnpaidInvoice ? `<button class="btn btn-secondary btn-sm" onclick="event.stopPropagation();window.App.openTicketDetail('${t.id}', 'ticket-invoice')"><i data-lucide="credit-card"></i> Thanh toán</button>` : ''}
                        ${canFeedback ? `<button class="btn btn-secondary btn-sm" onclick="event.stopPropagation();window.App.openFeedbackModal('${t.id}')"><i data-lucide="star"></i> Đánh giá</button>` : ''}
                        ${canCancel ? `<button class="btn btn-ghost btn-sm text-red" onclick="event.stopPropagation();window.App.cancelTicket('${t.id}')"><i data-lucide="x-circle"></i> Hủy</button>` : ''}
                        <button class="btn btn-secondary btn-sm" onclick="window.App.openTicketDetail('${t.id}')"><i data-lucide="eye"></i> Chi tiết</button>
                    </div>
                </div>
            </div>`;
        }).join('');
        if (window.lucide) lucide.createIcons({ nameAttr: 'data-lucide' });
    },

    // ============================================================
    // STAFF VIEWS
    // ============================================================
    initStaff: function(tabName) {
        const tab = tabName || 'staff-dashboard';
        this.updateNavQueueCount();
        if (tab === 'staff-dashboard') this.renderStaffDashboard();
        else if (tab === 'staff-queue') this.renderStaffQueue();
        else if (tab === 'staff-customers') this.renderStaffCustomers();
        else if (tab === 'staff-invoices') this.renderInvoices();
        else if (tab === 'staff-audit') this.renderAuditLog('staff-audit-tbody');
    },

    updateNavQueueCount: function() {
        const tickets = window.TCBData.getTickets();
        const active = tickets.filter(t => ['New', 'In Progress', 'Pending Approval'].includes(t.status));
        const el = document.getElementById('nav-queue-count');
        if (el) { el.textContent = active.length; el.style.display = active.length ? 'inline' : 'none'; }
    },

    renderStaffDashboard: function() {
        const user = window.Auth.getCurrentUser();
        const sub = document.getElementById('staff-greeting-subtitle');
        if (sub) sub.textContent = `Xin chào ${user.name}, đây là tình hình xử lý yêu cầu hỗ trợ thẻ hôm nay.`;

        const tickets = window.TCBData.getTickets();
        const today = new Date().toDateString();
        const newCount = tickets.filter(t => t.status === 'New').length;
        const inProg = tickets.filter(t => t.status === 'In Progress').length;
        const resolvedToday = tickets.filter(t => t.status === 'Resolved' && new Date(t.createdAt).toDateString() === today).length;
        const slaRisk = tickets.filter(t => {
            if (!['New', 'In Progress'].includes(t.status)) return false;
            return this.getSLARemainingMs(t) <= 2 * 3600000;
        }).length;

        const setEl = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
        setEl('staff-stat-new', newCount);
        setEl('staff-stat-inprogress', inProg);
        setEl('staff-stat-sla-risk', slaRisk);
        setEl('staff-stat-resolved-today', resolvedToday);

        // Urgent tickets: Priority segment + active status, sorted by SLA remaining
        const urgent = tickets.filter(t => ['New', 'In Progress'].includes(t.status))
            .sort((a, b) => this.getSLARemainingMs(a) - this.getSLARemainingMs(b))
            .slice(0, 5);

        const container = document.getElementById('staff-urgent-tickets');
        if (container) {
            if (urgent.length === 0) {
                container.innerHTML = `<p style="text-align:center;color:var(--text-muted);padding:20px;font-size:0.85rem;">Không có ticket khẩn cấp nào cần xử lý.</p>`;
            } else {
                container.innerHTML = urgent.map(t => `
                    <div class="queue-item ${t.segment === 'Priority' ? 'queue-item-priority' : ''}" onclick="window.App.openTicketDetail('${t.id}')">
                        <div class="queue-item-info">
                            <div class="queue-item-id">${t.id}</div>
                            <div class="queue-item-name">${t.customerName}</div>
                            <div class="queue-item-issue">${this.getIssueTypeLabel(t.issueType)}</div>
                        </div>
                        <div class="queue-item-sla">${this.renderSLABadge(t)}</div>
                        <div class="queue-item-actions">
                            <span class="badge ${t.segment === 'Priority' ? 'badge-priority' : 'badge-standard'}">${t.segment}</span>
                        </div>
                    </div>
                `).join('');
            }
        }
    },

    renderStaffQueue: function() {
        const statusFilter = document.getElementById('queue-status-filter')?.value || 'all';
        const segFilter = document.getElementById('queue-segment-filter')?.value || 'all';
        let tickets = window.TCBData.getTickets();

        if (statusFilter !== 'all') tickets = tickets.filter(t => t.status === statusFilter);
        if (segFilter !== 'all') tickets = tickets.filter(t => t.segment === segFilter);

        // Sort: Priority first, then SLA remaining
        tickets.sort((a, b) => {
            if (a.segment === 'Priority' && b.segment !== 'Priority') return -1;
            if (b.segment === 'Priority' && a.segment !== 'Priority') return 1;
            return this.getSLARemainingMs(a) - this.getSLARemainingMs(b);
        });

        const tbody = document.getElementById('staff-queue-tbody');
        if (!tbody) return;

        if (tickets.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:30px;color:var(--text-muted)">Không có ticket nào phù hợp với bộ lọc.</td></tr>`;
            return;
        }

        tbody.innerHTML = tickets.map(t => `
            <tr>
                <td><span class="ticket-card-id">${t.id}</span></td>
                <td><strong>${t.customerName}</strong><br><span style="font-size:0.72rem;color:var(--text-muted)">${t.phone || ''}</span></td>
                <td><span class="badge ${t.segment === 'Priority' ? 'badge-priority' : 'badge-standard'}">${t.segment}</span></td>
                <td>${this.getIssueTypeLabel(t.issueType)}</td>
                <td>${this.renderSLABadge(t)}</td>
                <td><span class="badge ${this.getStatusBadgeClass(t.status)}">${this.getStatusLabel(t.status)}</span></td>
                <td class="text-right">
                    <button class="btn btn-primary btn-sm" onclick="window.App.openTicketDetail('${t.id}')">
                        <i data-lucide="edit-3"></i> Xử lý
                    </button>
                </td>
            </tr>
        `).join('');
        if (window.lucide) lucide.createIcons({ nameAttr: 'data-lucide' });
    },

    renderStaffCustomers: function() {
        const tickets = window.TCBData.getTickets();
        const segFilter = document.getElementById('cust-filter-segment')?.value || 'all';
        const searchFilter = document.getElementById('cust-filter-search')?.value.toLowerCase() || '';

        // Aggregate customers from tickets
        const custMap = {};
        tickets.forEach(t => {
            if (!custMap[t.cif]) {
                custMap[t.cif] = { cif: t.cif, name: t.customerName, email: t.email, phone: t.phone, segment: t.segment, ticketCount: 0 };
            }
            custMap[t.cif].ticketCount++;
        });

        let customers = Object.values(custMap);
        if (segFilter !== 'all') customers = customers.filter(c => c.segment === segFilter);
        if (searchFilter) customers = customers.filter(c => c.name.toLowerCase().includes(searchFilter) || c.cif.includes(searchFilter));

        const tbody = document.getElementById('staff-customers-tbody');
        if (!tbody) return;

        if (customers.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:30px;color:var(--text-muted)">Không tìm thấy khách hàng.</td></tr>`;
            return;
        }

        tbody.innerHTML = customers.map(c => `
            <tr>
                <td><code style="font-size:0.78rem">${c.cif}</code></td>
                <td><strong>${c.name}</strong></td>
                <td><span class="badge ${c.segment === 'Priority' ? 'badge-priority' : 'badge-standard'}">${c.segment}</span></td>
                <td>${c.phone || '-'}</td>
                <td>${c.email || '-'}</td>
                <td><span class="badge badge-new">${c.ticketCount}</span></td>
                <td class="text-right">
                    <button class="btn btn-secondary btn-sm" onclick="window.App.showCustomerTickets('${c.cif}', '${c.name}')">
                        <i data-lucide="eye"></i>
                    </button>
                </td>
            </tr>
        `).join('');
        if (window.lucide) lucide.createIcons({ nameAttr: 'data-lucide' });
    },

    renderInvoices: function() {
        const invoices = window.TCBData.getInvoices();
        const tbody = document.getElementById('invoices-tbody');
        if (!tbody) return;

        if (invoices.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:30px;color:var(--text-muted)">Chưa có hóa đơn nào được lập.</td></tr>`;
            return;
        }

        tbody.innerHTML = invoices.map(inv => `
            <tr>
                <td><span class="ticket-card-id">${inv.id}</span></td>
                <td><a href="#" class="text-red" onclick="event.preventDefault();window.App.openTicketDetail('${inv.ticketId}')">${inv.ticketId}</a></td>
                <td>${inv.customerName}</td>
                <td>${inv.feeType}</td>
                <td><strong>${this.formatCurrency(inv.amount)}</strong></td>
                <td>${this.formatDate(inv.createdAt)}</td>
                <td><span class="badge ${inv.status === 'Đã thanh toán' ? 'badge-resolved' : 'badge-pending'}">${inv.status}</span></td>
            </tr>
        `).join('');
    },

    renderAuditLog: function(tbodyId) {
        const filterRole = document.getElementById('audit-role-filter')?.value || 'all';
        let logs = window.TCBData.getAuditLogs();
        if (filterRole !== 'all') logs = logs.filter(l => l.role === filterRole);

        const tbody = document.getElementById(tbodyId);
        if (!tbody) return;

        if (logs.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:30px;color:var(--text-muted)">Chưa có nhật ký nào.</td></tr>`;
            return;
        }

        tbody.innerHTML = logs.map(l => {
            const roleCls = l.role === 'Customer' ? 'audit-role-customer' : l.role === 'Manager' ? 'audit-role-manager' : 'audit-role-staff';
            return `<tr>
                <td style="white-space:nowrap;font-size:0.78rem">${this.formatDate(l.time)}</td>
                <td><strong>${l.user}</strong></td>
                <td><span class="badge ${roleCls}">${l.role}</span></td>
                <td>${l.action}</td>
                <td><span class="ticket-card-id">${l.ticketId}</span></td>
                <td style="font-size:0.78rem;color:var(--text-secondary)">${l.details}</td>
            </tr>`;
        }).join('');
    },

    // ============================================================
    // MANAGER VIEWS
    // ============================================================
    initManager: function(tabName) {
        const tab = tabName || 'manager-dashboard';
        if (tab === 'manager-dashboard') this.renderManagerDashboard();
        else if (tab === 'manager-tickets') this.renderManagerTickets();
        else if (tab === 'manager-reports') { /* analytics module */ }
        else if (tab === 'manager-audit') this.renderAuditLog('mgr-audit-tbody');
    },

    renderManagerDashboard: function() {
        const tickets = window.TCBData.getTickets();
        const resolved = tickets.filter(t => t.status === 'Resolved');
        const withFeedback = resolved.filter(t => t.feedback);

        const total = tickets.length;
        const slaHit = resolved.filter(t => {
            const deadline = this.getSLADeadline(t);
            return true; // Simplified: all resolved treated as SLA met for demo
        }).length;
        const slaRate = total > 0 ? Math.round((resolved.length / total) * 100) : 100;

        const avgTime = resolved.length > 0 ? 3.2 : 0; // Simplified avg for demo
        const csatTotal = withFeedback.reduce((sum, t) => sum + t.feedback.rating, 0);
        const csatAvg = withFeedback.length > 0 ? (csatTotal / withFeedback.length).toFixed(1) : '–';

        const setEl = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
        setEl('mgr-stat-total', total);
        setEl('mgr-stat-sla', slaRate + '%');
        setEl('mgr-stat-avg-time', avgTime + ' giờ');
        setEl('mgr-stat-csat', csatAvg + '/5');

        // Staff performance (simulated)
        const tbody = document.getElementById('staff-performance-tbody');
        if (tbody) {
            const staffData = [
                { name: 'Trần Minh Hoàng', handled: resolved.length + 2, resolved: resolved.length, sla: '97%', csat: csatAvg, rank: 1 },
                { name: 'Nguyễn Thùy Linh', handled: 8, resolved: 7, sla: '87.5%', csat: '4.3', rank: 2 },
                { name: 'Phạm Đức Thành', handled: 5, resolved: 4, sla: '80%', csat: '4.0', rank: 3 }
            ];
            tbody.innerHTML = staffData.map(s => `<tr>
                <td><strong>${s.name}</strong></td>
                <td>${s.handled}</td>
                <td>${s.resolved}</td>
                <td>${s.sla}</td>
                <td>⭐ ${s.csat}</td>
                <td><span class="perf-rank-${s.rank}">${s.rank === 1 ? '🥇' : s.rank === 2 ? '🥈' : '🥉'} #${s.rank}</span></td>
            </tr>`).join('');
        }
    },

    renderManagerTickets: function() {
        const statusFilter = document.getElementById('mgr-ticket-status-filter')?.value || 'all';
        let tickets = window.TCBData.getTickets();
        if (statusFilter !== 'all') tickets = tickets.filter(t => t.status === statusFilter);

        const tbody = document.getElementById('mgr-tickets-tbody');
        if (!tbody) return;

        if (tickets.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:30px;color:var(--text-muted)">Không có ticket nào.</td></tr>`;
            return;
        }

        tbody.innerHTML = tickets.map(t => {
            const slaMs = this.getSLARemainingMs(t);
            const slaOk = t.status === 'Resolved' || slaMs > 0;
            return `<tr>
                <td><span class="ticket-card-id">${t.id}</span></td>
                <td><strong>${t.customerName}</strong></td>
                <td><span class="badge ${t.segment === 'Priority' ? 'badge-priority' : 'badge-standard'}">${t.segment}</span></td>
                <td>${this.getIssueTypeLabel(t.issueType)}</td>
                <td style="font-size:0.78rem">${this.formatDate(t.createdAt)}</td>
                <td><span style="font-size:0.78rem;color:${slaOk ? 'var(--success-green)' : 'var(--brand-red)'}">
                    ${slaOk ? '✓ Đúng hạn' : '✗ Vi phạm'}
                </span></td>
                <td><span class="badge ${this.getStatusBadgeClass(t.status)}">${this.getStatusLabel(t.status)}</span></td>
                <td>${t.feedback ? `${'★'.repeat(t.feedback.rating)}` : '<span style="color:var(--text-muted);font-size:0.75rem">Chưa đánh giá</span>'}</td>
            </tr>`;
        }).join('');
    }
};

window.DashboardModule = DashboardModule;
