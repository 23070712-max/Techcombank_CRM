/* ==========================================================================
   TCB CRM - CUSTOMERS MODULE
   ========================================================================== */

const CustomersModule = {
    currentPage: 1,
    pageSize: 10,
    filteredCustomers: [],
    
    init: function() {
        this.registerEventListeners();
        this.renderCustomersTable();
    },
    
    registerEventListeners: function() {
        // Filter Inputs
        const filterIds = ['filter-segment', 'filter-type', 'filter-status', 'filter-search-name'];
        filterIds.forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                el.addEventListener('change', () => {
                    this.currentPage = 1;
                    this.renderCustomersTable();
                });
                if (el.tagName === 'INPUT') {
                    el.addEventListener('input', () => {
                        this.currentPage = 1;
                        this.renderCustomersTable();
                    });
                }
            }
        });
        
        // Pagination Buttons
        const prevBtn = document.getElementById('btn-page-prev');
        const nextBtn = document.getElementById('btn-page-next');
        
        if (prevBtn) {
            prevBtn.addEventListener('click', () => {
                if (this.currentPage > 1) {
                    this.currentPage--;
                    this.renderCustomersTable();
                }
            });
        }
        
        if (nextBtn) {
            nextBtn.addEventListener('click', () => {
                const totalPages = Math.ceil(this.filteredCustomers.length / this.pageSize);
                if (this.currentPage < totalPages) {
                    this.currentPage++;
                    this.renderCustomersTable();
                }
            });
        }
        
        // Customer Profile Slide-over Sub-tabs Switching
        const soTabBtns = document.querySelectorAll('.so-tab-btn');
        soTabBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const targetTab = e.target.getAttribute('data-so-tab');
                
                // Toggle buttons active class
                soTabBtns.forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                
                // Toggle content panels
                document.querySelectorAll('.so-tab-content').forEach(panel => {
                    panel.classList.remove('active');
                });
                document.getElementById(`so-tab-${targetTab}`).classList.add('active');
            });
        });
        
        // Collapsible Interaction Form Toggle inside Slide-over
        const addIntBtn = document.getElementById('add-interaction-btn');
        const intForm = document.getElementById('interaction-form');
        const cancelIntBtn = document.getElementById('cancel-interaction-btn');
        
        if (addIntBtn && intForm) {
            addIntBtn.addEventListener('click', () => {
                intForm.classList.remove('hidden');
                document.getElementById('int-date').value = new Date().toISOString().slice(0, 16);
            });
        }
        
        if (cancelIntBtn && intForm) {
            cancelIntBtn.addEventListener('click', () => {
                intForm.classList.add('hidden');
                intForm.reset();
            });
        }
        
        // Add Interaction Form Submit
        if (intForm) {
            intForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleSaveInteraction();
            });
        }
    },
    
    renderCustomersTable: function() {
        const customers = window.CRMData.getCustomers();
        const segmentFilter = document.getElementById('filter-segment').value;
        const typeFilter = document.getElementById('filter-type').value;
        const statusFilter = document.getElementById('filter-status').value;
        const searchQuery = document.getElementById('filter-search-name').value.trim().toLowerCase();
        
        // 1. Filter customers
        this.filteredCustomers = customers.filter(c => {
            const matchesSegment = segmentFilter === 'all' || c.segment === segmentFilter;
            const matchesType = typeFilter === 'all' || c.type === typeFilter;
            const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
            
            const matchesSearch = c.name.toLowerCase().includes(searchQuery) || 
                                  c.cif.includes(searchQuery) ||
                                  c.phone.includes(searchQuery) ||
                                  c.email.toLowerCase().includes(searchQuery);
                                  
            return matchesSegment && matchesType && matchesStatus && matchesSearch;
        });
        
        // 2. Render Page size & calculations
        const totalItems = this.filteredCustomers.length;
        const totalPages = Math.ceil(totalItems / this.pageSize) || 1;
        
        if (this.currentPage > totalPages) {
            this.currentPage = totalPages;
        }
        
        const startIdx = (this.currentPage - 1) * this.pageSize;
        const endIdx = Math.min(startIdx + this.pageSize, totalItems);
        
        // Update pagination UI elements
        const pagStart = document.getElementById('pag-start');
        const pagEnd = document.getElementById('pag-end');
        const pagTotal = document.getElementById('pag-total');
        
        if (pagStart) pagStart.innerText = totalItems === 0 ? 0 : startIdx + 1;
        if (pagEnd) pagEnd.innerText = endIdx;
        if (pagTotal) pagTotal.innerText = totalItems;
        
        // Enable/Disable pagination buttons
        const prevBtn = document.getElementById('btn-page-prev');
        const nextBtn = document.getElementById('btn-page-next');
        if (prevBtn) prevBtn.disabled = this.currentPage === 1;
        if (nextBtn) nextBtn.disabled = this.currentPage === totalPages || totalItems === 0;
        
        // 3. Render Table rows
        const tbody = document.querySelector('#customers-main-table tbody');
        tbody.innerHTML = '';
        
        if (totalItems === 0) {
            tbody.innerHTML = `<tr><td colspan="8" class="text-center" style="padding:48px; color:var(--text-secondary);">Không tìm thấy khách hàng nào khớp với bộ lọc.</td></tr>`;
            return;
        }
        
        const pageCustomers = this.filteredCustomers.slice(startIdx, endIdx);
        
        pageCustomers.forEach(c => {
            const tr = document.createElement('tr');
            
            // Render Segment Badge
            let segmentBadge = 'badge-blue';
            if (c.segment === 'Diamond Elite') segmentBadge = 'badge-purple';
            if (c.segment === 'Diamond') segmentBadge = 'badge-gold';
            if (c.segment === 'Gold') segmentBadge = 'badge-warning';
            
            // Status Badge
            const statusBadge = c.status === 'Active' ? 'badge-green' : 'badge-red';
            const statusText = c.status === 'Active' ? 'Hoạt động' : 'Tạm khóa';
            
            // Total AUM
            const totalAUM = c.casaBal + c.depositBal;
            
            // Short initials for avatar
            const initials = c.name.split(' ').slice(-2).map(n => n[0]).join('').toUpperCase();
            
            tr.innerHTML = `
                <td><strong>${c.cif}</strong></td>
                <td>
                    <div class="td-avatar-group">
                        <div class="td-avatar">${initials}</div>
                        <div class="td-primary-info">
                            <span class="td-title text-cust-profile-trigger" data-cif="${c.cif}">${c.name}</span>
                            <span class="td-sub">${c.phone}</span>
                        </div>
                    </div>
                </td>
                <td><span class="badge ${segmentBadge}">${c.segment}</span></td>
                <td><strong>${totalAUM.toLocaleString('vi-VN')} đ</strong></td>
                <td>${c.depositBal.toLocaleString('vi-VN')} đ</td>
                <td>${c.loanBal > 0 ? `<span class="text-orange">${c.loanBal.toLocaleString('vi-VN')} đ</span>` : '0 đ'}</td>
                <td><span class="badge ${statusBadge}">${statusText}</span></td>
                <td class="text-right">
                    <button class="action-row-btn btn-edit-customer" data-cif="${c.cif}" title="Sửa thông tin">
                        <i data-lucide="edit"></i>
                    </button>
                    <button class="action-row-btn btn-delete-customer" data-cif="${c.cif}" title="Xóa khách hàng">
                        <i data-lucide="trash-2"></i>
                    </button>
                </td>
            `;
            
            tbody.appendChild(tr);
        });
        
        // Reinitialize icons
        if (window.lucide) {
            window.lucide.createIcons({
                attrs: {
                    class: 'lucide-icon'
                },
                nameAttr: 'data-lucide'
            });
        }
        
        // Attach click triggers
        tbody.querySelectorAll('.text-cust-profile-trigger').forEach(el => {
            el.addEventListener('click', (e) => {
                const cif = e.target.getAttribute('data-cif');
                window.App.showCustomerProfile(cif);
            });
        });
        
        tbody.querySelectorAll('.btn-edit-customer').forEach(el => {
            el.addEventListener('click', (e) => {
                e.stopPropagation();
                // Get nearest button or path element and get data-cif attribute
                const btn = e.target.closest('.btn-edit-customer');
                const cif = btn.getAttribute('data-cif');
                this.showEditCustomerModal(cif);
            });
        });

        tbody.querySelectorAll('.btn-delete-customer').forEach(el => {
            el.addEventListener('click', (e) => {
                e.stopPropagation();
                const btn = e.target.closest('.btn-delete-customer');
                const cif = btn.getAttribute('data-cif');
                this.handleDeleteCustomer(cif);
            });
        });
    },
    
    populateSlideover: function(customer) {
        // Set basic details
        document.getElementById('so-cust-name').innerText = customer.name;
        document.getElementById('so-cust-cif').innerText = customer.cif;
        document.getElementById('so-cust-phone').innerText = customer.phone;
        document.getElementById('so-cust-email').innerText = customer.email;
        document.getElementById('so-cust-type').innerText = customer.type;
        document.getElementById('so-cust-rm').innerText = customer.rm;
        document.getElementById('so-cust-address').innerText = customer.address || 'Chưa cập nhật';
        document.getElementById('so-cust-notes').innerText = customer.notes || 'Không có ghi chú đặc biệt.';
        
        // Set Segment badge
        const vipBadge = document.getElementById('so-cust-vip');
        vipBadge.className = 'badge';
        vipBadge.innerText = customer.segment;
        if (customer.segment === 'Diamond Elite') vipBadge.classList.add('badge-purple');
        else if (customer.segment === 'Diamond') vipBadge.classList.add('badge-gold');
        else if (customer.segment === 'Gold') vipBadge.classList.add('badge-warning');
        else vipBadge.classList.add('badge-blue');
        
        // Set summary cards
        const totalAUM = customer.casaBal + customer.depositBal;
        document.getElementById('so-cust-total-aum').innerText = `${(totalAUM / 1000000000).toFixed(2)} Tỷ đ`;
        document.getElementById('so-cust-deposit-bal').innerText = `${(customer.depositBal / 1000000000).toFixed(2)} Tỷ đ`;
        document.getElementById('so-cust-loan-bal').innerText = `${(customer.loanBal / 1000000000).toFixed(2)} Tỷ đ`;
        
        // Financial Products Detail Tab
        document.getElementById('so-prod-casa').innerText = `${customer.casaBal.toLocaleString('vi-VN')} đ`;
        document.getElementById('so-prod-deposit').innerText = `${customer.depositBal.toLocaleString('vi-VN')} đ`;
        document.getElementById('so-prod-loan').innerText = customer.loanBal > 0 ? `-${customer.loanBal.toLocaleString('vi-VN')} đ` : '0 đ';
        
        // Populate Slideover Transactions Tab
        const allTransactions = window.CRMData.getTransactions();
        const custTransactions = allTransactions.filter(t => t.cif === customer.cif);
        const txTbody = document.querySelector('#customer-profile-tx-table tbody');
        txTbody.innerHTML = '';
        
        if (custTransactions.length === 0) {
            txTbody.innerHTML = `<tr><td colspan="5" style="padding:16px; text-align:center; color:var(--text-secondary)">Chưa có giao dịch phát sinh.</td></tr>`;
        } else {
            custTransactions.forEach(tx => {
                const tr = document.createElement('tr');
                const dateObj = new Date(tx.date);
                const timeStr = `${dateObj.getDate()}/${dateObj.getMonth() + 1} ${dateObj.getHours().toString().padStart(2, '0')}:${dateObj.getMinutes().toString().padStart(2, '0')}`;
                
                let stClass = 'badge-green';
                if (tx.status === 'Chờ duyệt') stClass = 'badge-warning';
                if (tx.status === 'Thất bại') stClass = 'badge-red';
                
                tr.innerHTML = `
                    <td><strong>${tx.id.substring(tx.id.length - 6)}</strong></td>
                    <td>${tx.type}</td>
                    <td><strong>${(tx.amount / 1000000).toLocaleString('vi-VN')} Tr</strong></td>
                    <td><span class="td-sub">${timeStr}</span></td>
                    <td><span class="badge ${stClass}">${tx.status}</span></td>
                `;
                txTbody.appendChild(tr);
            });
        }
        
        // Populate Slideover Timeline (Care Activities)
        this.renderTimeline(customer);
        
        // Reset sub-tab display to 'general'
        document.querySelectorAll('.so-tab-btn').forEach(btn => btn.classList.remove('active'));
        document.querySelector('.so-tab-btn[data-so-tab="general"]').classList.add('active');
        document.querySelectorAll('.so-tab-content').forEach(p => p.classList.remove('active'));
        document.getElementById('so-tab-general').classList.add('active');
        
        // Attach slide-over actions
        const editBtn = document.getElementById('so-edit-customer-btn');
        const deleteBtn = document.getElementById('so-delete-customer-btn');
        
        // Clone and replace buttons to strip old listeners cleanly
        const newEditBtn = editBtn.cloneNode(true);
        const newDeleteBtn = deleteBtn.cloneNode(true);
        editBtn.parentNode.replaceChild(newEditBtn, editBtn);
        deleteBtn.parentNode.replaceChild(newDeleteBtn, deleteBtn);
        
        newEditBtn.addEventListener('click', () => {
            window.App.closeCustomerProfile();
            this.showEditCustomerModal(customer.cif);
        });
        
        newDeleteBtn.addEventListener('click', () => {
            window.App.closeCustomerProfile();
            this.handleDeleteCustomer(customer.cif);
        });
    },
    
    renderTimeline: function(customer) {
        const timeline = document.getElementById('customer-activities-timeline');
        timeline.innerHTML = '';
        
        const interactions = customer.interactions || [];
        
        if (interactions.length === 0) {
            timeline.innerHTML = `<p style="padding:12px; color:var(--text-secondary); text-align:center">Chưa ghi nhận hoạt động chăm sóc nào.</p>`;
            return;
        }
        
        interactions.forEach(item => {
            const tItem = document.createElement('div');
            tItem.className = 'timeline-item';
            
            const dateObj = new Date(item.date);
            const timeStr = `${dateObj.getDate()}/${dateObj.getMonth() + 1}/${dateObj.getFullYear()} ${dateObj.getHours().toString().padStart(2, '0')}:${dateObj.getMinutes().toString().padStart(2, '0')}`;
            
            tItem.innerHTML = `
                <div class="timeline-dot"></div>
                <div class="timeline-header">
                    <span class="timeline-type">${item.type}</span>
                    <span class="timeline-time">${timeStr}</span>
                </div>
                <div class="timeline-content">${item.content}</div>
            `;
            timeline.appendChild(tItem);
        });
    },
    
    handleSaveInteraction: function() {
        const currentCif = document.getElementById('so-cust-cif').innerText;
        const customers = window.CRMData.getCustomers();
        const customer = customers.find(c => c.cif === currentCif);
        
        if (customer) {
            const intType = document.getElementById('int-type').value;
            const intDate = document.getElementById('int-date').value;
            const intContent = document.getElementById('int-content').value.trim();
            
            const newInt = {
                type: intType,
                date: intDate || new Date().toISOString(),
                content: intContent
            };
            
            if (!customer.interactions) customer.interactions = [];
            customer.interactions.unshift(newInt);
            
            window.CRMData.updateCustomer(customer);
            
            // Re-render timeline & reset form
            this.renderTimeline(customer);
            
            const intForm = document.getElementById('interaction-form');
            intForm.classList.add('hidden');
            intForm.reset();
        }
    },
    
    showAddCustomerModal: function() {
        const modal = document.getElementById('customer-modal-backdrop');
        const form = document.getElementById('customer-form');
        form.reset();
        
        document.getElementById('cust-modal-title').innerText = "Thêm khách hàng mới";
        document.getElementById('cust-id-hidden').value = "";
        document.getElementById('cust-cif').readOnly = false;
        document.getElementById('cust-cif').classList.remove('input-readonly');
        
        modal.classList.remove('hidden');
    },
    
    showEditCustomerModal: function(cif) {
        const modal = document.getElementById('customer-modal-backdrop');
        const form = document.getElementById('customer-form');
        form.reset();
        
        const customer = window.CRMData.getCustomers().find(c => c.cif === cif);
        
        if (customer) {
            document.getElementById('cust-modal-title').innerText = "Chỉnh sửa hồ sơ khách hàng";
            document.getElementById('cust-id-hidden').value = customer.cif;
            document.getElementById('cust-cif').value = customer.cif;
            document.getElementById('cust-cif').readOnly = true;
            document.getElementById('cust-cif').classList.add('input-readonly');
            
            document.getElementById('cust-name').value = customer.name;
            document.getElementById('cust-phone').value = customer.phone;
            document.getElementById('cust-email').value = customer.email;
            document.getElementById('cust-segment').value = customer.segment;
            document.getElementById('cust-type').value = customer.type;
            document.getElementById('cust-deposit').value = customer.depositBal;
            document.getElementById('cust-loan').value = customer.loanBal;
            document.getElementById('cust-address').value = customer.address || "";
            document.getElementById('cust-notes').value = customer.notes || "";
            
            modal.classList.remove('hidden');
        }
    },
    
    handleSaveCustomer: function(formData) {
        const hiddenCif = formData.get('cif_hidden');
        
        const customerData = {
            cif: formData.get('cif'),
            name: formData.get('name'),
            phone: formData.get('phone'),
            email: formData.get('email'),
            segment: formData.get('segment'),
            type: formData.get('type'),
            casaBal: 0, // default placeholder, if new customer let's calculate
            depositBal: parseFloat(formData.get('deposit')) || 0,
            loanBal: parseFloat(formData.get('loan')) || 0,
            address: formData.get('address'),
            notes: formData.get('notes'),
            rm: "Trần Minh Hoàng", // assign to current RM
            status: "Active"
        };
        
        if (hiddenCif) {
            // Edit existing
            window.CRMData.updateCustomer(customerData);
        } else {
            // Create new
            // Validate CIF uniqueness
            const exists = window.CRMData.getCustomers().some(c => c.cif === customerData.cif);
            if (exists) {
                alert("Mã CIF này đã tồn tại trên hệ thống. Vui lòng nhập mã CIF khác.");
                return;
            }
            
            customerData.casaBal = 50000000; // seed 50 million initial CASA
            customerData.casaAccount = "1903" + Math.floor(1000000000 + Math.random() * 9000000000).toString();
            customerData.depositAccount = customerData.depositBal > 0 ? "FD" + Math.floor(10000000 + Math.random() * 90000000).toString() : "";
            customerData.loanAccount = customerData.loanBal > 0 ? "LN" + Math.floor(10000000 + Math.random() * 90000000).toString() : "";
            customerData.interactions = [{
                type: "Giao dịch",
                date: new Date().toISOString(),
                content: "Thiết lập thông tin khách hàng mới trên hệ thống TCB CRM."
            }];
            
            window.CRMData.addCustomer(customerData);
        }
        
        // Hide Modal
        document.getElementById('customer-modal-backdrop').classList.add('hidden');
        this.renderCustomersTable();
        
        // If Dashboard is currently initialized, update it
        if (window.DashboardModule && window.App.currentTab === 'dashboard') {
            window.DashboardModule.init();
        }
    },
    
    handleDeleteCustomer: function(cif) {
        const customer = window.CRMData.getCustomers().find(c => c.cif === cif);
        if (!customer) return;
        
        const confirmDelete = confirm(`Bạn có chắc chắn muốn xóa khách hàng "${customer.name}" (CIF: ${cif}) khỏi hệ thống? Thao tác này sẽ xóa tất cả giao dịch và công việc liên quan.`);
        
        if (confirmDelete) {
            window.CRMData.deleteCustomer(cif);
            this.renderCustomersTable();
            
            if (window.DashboardModule && window.App.currentTab === 'dashboard') {
                window.DashboardModule.init();
            }
        }
    }
};

window.CustomersModule = CustomersModule;
