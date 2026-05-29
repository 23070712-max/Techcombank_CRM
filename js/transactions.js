/* ==========================================================================
   TCB CRM - TRANSACTIONS MODULE
   ========================================================================== */

const TransactionsModule = {
    init: function() {
        this.registerEventListeners();
        this.renderTransactionsTable();
        this.populateCustomerSelector();
    },
    
    registerEventListeners: function() {
        const filterIds = ['tx-filter-type', 'tx-filter-status', 'tx-filter-amount', 'tx-filter-search'];
        filterIds.forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                el.addEventListener('change', () => this.renderTransactionsTable());
                if (el.tagName === 'INPUT') {
                    el.addEventListener('input', () => this.renderTransactionsTable());
                }
            }
        });
    },
    
    renderTransactionsTable: function() {
        const transactions = window.CRMData.getTransactions();
        
        const typeFilter = document.getElementById('tx-filter-type').value;
        const statusFilter = document.getElementById('tx-filter-status').value;
        const amountFilter = document.getElementById('tx-filter-amount').value;
        const searchQuery = document.getElementById('tx-filter-search').value.trim().toLowerCase();
        
        // Filter transactions
        const filtered = transactions.filter(tx => {
            const matchesType = typeFilter === 'all' || tx.type === typeFilter;
            const matchesStatus = statusFilter === 'all' || tx.status === statusFilter;
            
            let matchesAmount = true;
            if (amountFilter === 'large') {
                matchesAmount = tx.amount >= 1000000000; // >= 1 Billion
            } else if (amountFilter === 'medium') {
                matchesAmount = tx.amount >= 100000000 && tx.amount < 1000000000; // 100m to 1B
            } else if (amountFilter === 'small') {
                matchesAmount = tx.amount < 100000000; // < 100m
            }
            
            const matchesSearch = tx.id.toLowerCase().includes(searchQuery) ||
                                  tx.name.toLowerCase().includes(searchQuery) ||
                                  tx.cif.includes(searchQuery) ||
                                  (tx.description && tx.description.toLowerCase().includes(searchQuery));
                                  
            return matchesType && matchesStatus && matchesAmount && matchesSearch;
        });
        
        const tbody = document.querySelector('#transactions-main-table tbody');
        tbody.innerHTML = '';
        
        if (filtered.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8" class="text-center" style="padding:48px; color:var(--text-secondary);">Không tìm thấy giao dịch nào khớp với bộ lọc.</td></tr>`;
            return;
        }
        
        filtered.forEach(tx => {
            const tr = document.createElement('tr');
            
            // Format time
            const dateObj = new Date(tx.date);
            const timeStr = `${dateObj.getDate()}/${dateObj.getMonth() + 1}/${dateObj.getFullYear()} ${dateObj.getHours().toString().padStart(2, '0')}:${dateObj.getMinutes().toString().padStart(2, '0')}`;
            
            // Status badge class
            let badgeClass = 'badge-green';
            if (tx.status === 'Chờ duyệt') badgeClass = 'badge-warning';
            if (tx.status === 'Thất bại') badgeClass = 'badge-red';
            
            // Transaction type badge
            let typeBadgeClass = 'badge-blue';
            if (tx.type === 'Tiết kiệm') typeBadgeClass = 'badge-gold';
            if (tx.type === 'Giải ngân') typeBadgeClass = 'badge-purple';
            if (tx.type === 'Thu nợ') typeBadgeClass = 'badge-red';
            
            tr.innerHTML = `
                <td><strong>${tx.id}</strong></td>
                <td>
                    <div class="td-primary-info">
                        <span class="td-title text-cust-profile-trigger" data-cif="${tx.cif}">${tx.name}</span>
                        <span class="td-sub">CIF: ${tx.cif}</span>
                    </div>
                </td>
                <td><span class="badge ${typeBadgeClass}">${tx.type}</span></td>
                <td><span class="td-sub">${tx.account || 'N/A'}</span></td>
                <td><strong>${tx.amount.toLocaleString('vi-VN')} đ</strong></td>
                <td><span class="td-sub">${timeStr}</span></td>
                <td><span class="badge ${badgeClass}">${tx.status}</span></td>
                <td><span class="td-sub" title="${tx.description}">${tx.description}</span></td>
            `;
            tbody.appendChild(tr);
        });
        
        // Attach click triggers for customer profiles
        tbody.querySelectorAll('.text-cust-profile-trigger').forEach(el => {
            el.addEventListener('click', (e) => {
                const cif = e.target.getAttribute('data-cif');
                window.App.showCustomerProfile(cif);
            });
        });
    },
    
    populateCustomerSelector: function() {
        const customers = window.CRMData.getCustomers();
        
        // 1. Selector for Transactions Modal
        const txSelect = document.getElementById('tx-cust-cif');
        if (txSelect) {
            txSelect.innerHTML = '<option value="" disabled selected>-- Chọn khách hàng --</option>';
            customers.forEach(c => {
                const opt = document.createElement('option');
                opt.value = c.cif;
                opt.innerText = `${c.name} - CIF: ${c.cif} (AUM: ${( (c.casaBal + c.depositBal) / 1000000000).toFixed(1)} Tỷ)`;
                txSelect.appendChild(opt);
            });
        }
    },
    
    showTransactionModal: function() {
        const modal = document.getElementById('transaction-modal-backdrop');
        const form = document.getElementById('transaction-form');
        form.reset();
        
        this.populateCustomerSelector();
        modal.classList.remove('hidden');
    },
    
    handleCreateTransaction: function(formData) {
        const cif = formData.get('cif');
        const type = formData.get('type');
        const amount = parseFloat(formData.get('amount'));
        const account = formData.get('account') || 'N/A';
        const status = formData.get('status') || 'Thành công';
        const description = formData.get('description');
        
        const customer = window.CRMData.getCustomers().find(c => c.cif === cif);
        if (!customer) {
            alert("Vui lòng chọn khách hàng hợp lệ.");
            return;
        }
        
        // Generate Transaction ID: TXYYYYMMDD[4 random digits]
        const today = new Date();
        const dateStr = today.getFullYear().toString() + 
                        (today.getMonth() + 1).toString().padStart(2, '0') + 
                        today.getDate().toString().padStart(2, '0');
        const randStr = Math.floor(1000 + Math.random() * 9000).toString();
        const txId = `TX${dateStr}${randStr}`;
        
        const newTx = {
            id: txId,
            cif: cif,
            name: customer.name,
            type: type,
            account: account,
            amount: amount,
            date: today.toISOString(),
            status: status,
            description: description
        };
        
        window.CRMData.addTransaction(newTx);
        
        // Hide Modal
        document.getElementById('transaction-modal-backdrop').classList.add('hidden');
        this.renderTransactionsTable();
        
        // Update dashboard if needed
        if (window.DashboardModule && window.App.currentTab === 'dashboard') {
            window.DashboardModule.init();
        }
    }
};

window.TransactionsModule = TransactionsModule;
