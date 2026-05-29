/* ==========================================================================
   TCB CARD SERVICE SUPPORT CRM - MOCK DATA MODULE
   ========================================================================== */

// Demo Users
const DEFAULT_USERS = [
    { email: "customer@tcb.com", password: "123456", name: "Nguyễn Văn A", role: "Customer", cif: "87412025", segment: "Priority" },
    { email: "staff@tcb.com", password: "123456", name: "Trần Minh Hoàng", role: "Staff" },
    { email: "manager@tcb.com", password: "123456", name: "Phạm Minh Trí", role: "Manager" }
];

// Initial Seed Tickets
const INITIAL_TICKETS = [
    {
        id: "TCB-2025-08741",
        cif: "87412025",
        customerName: "Nguyễn Văn A",
        email: "customer@tcb.com",
        phone: "0901234567",
        segment: "Priority",
        issueType: "Failed Transaction",
        amount: 500000,
        description: "Rút tiền tại cây ATM Techcombank số 12 Lý Thường Kiệt, giao dịch báo lỗi trừ tiền 500,000 VND nhưng ATM không nhả tiền mặt.",
        evidence: "receipt_atm_error.png",
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
        slaDuration: 4 * 60 * 60 * 1000, // 4 hours in ms
        status: "In Progress",
        assignedDept: "Card Service Department",
        invoiceId: "INV-8741",
        chatter: [
            { user: "Trần Minh Hoàng", role: "Staff", date: new Date(Date.now() - 1.5 * 60 * 60 * 1000).toISOString(), content: "Đã tiếp nhận yêu cầu tra soát giao dịch ATM. Đang liên hệ với bộ phận kỹ thuật để kiểm tra nhật ký (journal log) của cây ATM số 12." },
            { user: "Nguyễn Văn A", role: "Customer", date: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), content: "Tôi cần tiền gấp, mong ngân hàng kiểm tra và hoàn trả sớm giúp tôi." }
        ],
        feedback: null
    },
    {
        id: "TCB-2026-00002",
        cif: "28475812",
        customerName: "Trần Thị Lan Anh",
        email: "lananh.tran@gmail.com",
        phone: "0912345678",
        segment: "Standard",
        issueType: "Card Lock/Unlock",
        amount: 0,
        description: "Nghi ngờ bị lộ thông tin thẻ tín dụng khi thanh toán online, yêu cầu khóa thẻ khẩn cấp và mở khóa thẻ phụ.",
        evidence: "",
        createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(), // 5 hours ago
        slaDuration: 2 * 60 * 60 * 1000, // 2 hours
        status: "Resolved",
        assignedDept: "None",
        invoiceId: "",
        chatter: [
            { user: "Trần Minh Hoàng", role: "Staff", date: new Date(Date.now() - 4.5 * 60 * 60 * 1000).toISOString(), content: "Đã khóa thẻ chính thành công trên hệ thống Way4. Đã kích hoạt thẻ phụ hoạt động bình thường." }
        ],
        feedback: {
            rating: 5,
            comment: "Khóa thẻ rất nhanh chóng và nhân viên hỗ trợ nhiệt tình!",
            date: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString()
        }
    },
    {
        id: "TCB-2026-00003",
        cif: "56294810",
        customerName: "Lê Hoàng Nam",
        email: "namlh.tech@gmail.com",
        phone: "0944556677",
        segment: "Standard",
        issueType: "Card Replacement",
        amount: 0,
        description: "Thẻ ATM Active Plus bị xước nặng dải từ, máy ATM không đọc được thẻ. Yêu cầu cấp lại thẻ vật lý mới.",
        evidence: "card_scratched.jpg",
        createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(), // 1 hour ago
        slaDuration: 24 * 60 * 60 * 1000, // 24 hours
        status: "New",
        assignedDept: "Card Service Department",
        invoiceId: "",
        chatter: [],
        feedback: null
    }
];

// Initial Invoices
const INITIAL_INVOICES = [
    {
        id: "INV-8741",
        ticketId: "TCB-2025-08741",
        customerName: "Nguyễn Văn A",
        feeType: "Phí tra soát giao dịch (Hoàn trả nếu lỗi ATM)",
        amount: 110000,
        createdAt: new Date(Date.now() - 1.5 * 60 * 60 * 1000).toISOString(),
        status: "Đã thanh toán"
    }
];

// Initial Audit Logs
const INITIAL_AUDIT_LOGS = [
    {
        time: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
        user: "Trần Thị Lan Anh",
        role: "Customer",
        action: "Tạo yêu cầu khóa thẻ",
        ticketId: "TCB-2026-00002",
        details: "Yêu cầu khóa thẻ tín dụng khẩn cấp do nghi ngờ lộ thông tin"
    },
    {
        time: new Date(Date.now() - 4.5 * 60 * 60 * 1000).toISOString(),
        user: "Trần Minh Hoàng",
        role: "Staff",
        action: "Khóa thẻ & Cập nhật trạng thái",
        ticketId: "TCB-2026-00002",
        details: "Đã khóa thẻ chính và cập nhật trạng thái Resolved cho ticket."
    },
    {
        time: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
        user: "Trần Thị Lan Anh",
        role: "Customer",
        action: "Gửi phản hồi dịch vụ",
        ticketId: "TCB-2026-00002",
        details: "Đánh giá 5 sao: Khóa thẻ rất nhanh chóng!"
    },
    {
        time: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        user: "Nguyễn Văn A",
        role: "Customer",
        action: "Tạo yêu cầu tra soát",
        ticketId: "TCB-2025-08741",
        details: "Yêu cầu tra soát giao dịch lỗi trừ tiền ATM 500,000 VND"
    },
    {
        time: new Date(Date.now() - 1.5 * 60 * 60 * 1000).toISOString(),
        user: "Trần Minh Hoàng",
        role: "Staff",
        action: "Tạo hóa đơn dịch vụ",
        ticketId: "TCB-2025-08741",
        details: "Lập hóa đơn INV-8741 phí tra soát 110,000 VND"
    },
    {
        time: new Date(Date.now() - 1.4 * 60 * 60 * 1000).toISOString(),
        user: "Nguyễn Văn A",
        role: "Customer",
        action: "Thanh toán hóa đơn",
        ticketId: "TCB-2025-08741",
        details: "Thanh toán thành công hóa đơn INV-8741 phí tra soát"
    },
    {
        time: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
        user: "Lê Hoàng Nam",
        role: "Customer",
        action: "Tạo yêu cầu cấp lại thẻ",
        ticketId: "TCB-2026-00003",
        details: "Yêu cầu cấp lại thẻ vật lý bị hỏng dải từ"
    }
];

// Seed Database Function
const DBSeed = {
    init: function() {
        if (!localStorage.getItem('tcb_users')) {
            localStorage.setItem('tcb_users', JSON.stringify(DEFAULT_USERS));
        }
        if (!localStorage.getItem('tcb_tickets')) {
            localStorage.setItem('tcb_tickets', JSON.stringify(INITIAL_TICKETS));
        }
        if (!localStorage.getItem('tcb_invoices')) {
            localStorage.setItem('tcb_invoices', JSON.stringify(INITIAL_INVOICES));
        }
        if (!localStorage.getItem('tcb_audit_logs')) {
            localStorage.setItem('tcb_audit_logs', JSON.stringify(INITIAL_AUDIT_LOGS));
        }
    }
};

DBSeed.init();

// Data Management Wrapper
const TCBData = {
    getUsers: function() {
        return JSON.parse(localStorage.getItem('tcb_users'));
    },
    
    getTickets: function() {
        return JSON.parse(localStorage.getItem('tcb_tickets'));
    },
    
    saveTickets: function(tickets) {
        localStorage.setItem('tcb_tickets', JSON.stringify(tickets));
        window.dispatchEvent(new Event('tcb-data-changed'));
    },
    
    getInvoices: function() {
        return JSON.parse(localStorage.getItem('tcb_invoices'));
    },
    
    saveInvoices: function(invoices) {
        localStorage.setItem('tcb_invoices', JSON.stringify(invoices));
        window.dispatchEvent(new Event('tcb-data-changed'));
    },
    
    getAuditLogs: function() {
        return JSON.parse(localStorage.getItem('tcb_audit_logs')) || [];
    },
    
    saveAuditLogs: function(logs) {
        localStorage.setItem('tcb_audit_logs', JSON.stringify(logs));
    },
    
    // Log Action Helper
    logAction: function(user, role, action, ticketId, details) {
        const logs = this.getAuditLogs();
        logs.unshift({
            time: new Date().toISOString(),
            user,
            role,
            action,
            ticketId: ticketId || "N/A",
            details
        });
        this.saveAuditLogs(logs);
        window.dispatchEvent(new Event('tcb-data-changed'));
    },
    
    // Create Ticket
    addTicket: function(ticket, user) {
        const tickets = this.getTickets();
        tickets.unshift(ticket);
        this.saveTickets(tickets);
        this.logAction(user.name, user.role, "Tạo ticket hỗ trợ mới", ticket.id, `Loại sự cố: ${ticket.issueType}, Mô tả: ${ticket.description.slice(0, 50)}...`);
    },
    
    // Update Ticket Details/Status
    updateTicket: function(updatedTicket, user) {
        const tickets = this.getTickets();
        const idx = tickets.findIndex(t => t.id === updatedTicket.id);
        if (idx !== -1) {
            const original = tickets[idx];
            const oldStatus = original.status;
            tickets[idx] = { ...original, ...updatedTicket };
            this.saveTickets(tickets);
            
            // Log status change if status updated
            if (updatedTicket.status && updatedTicket.status !== oldStatus) {
                this.logAction(user.name, user.role, "Cập nhật trạng thái ticket", updatedTicket.id, `Thay đổi trạng thái từ ${oldStatus} sang ${updatedTicket.status}`);
            } else {
                this.logAction(user.name, user.role, "Cập nhật thông tin ticket", updatedTicket.id, `Chỉnh sửa nội dung hoặc ghi chú.`);
            }
            return true;
        }
        return false;
    },
    
    // Delete/Cancel Ticket
    cancelTicket: function(ticketId, user) {
        const tickets = this.getTickets();
        const idx = tickets.findIndex(t => t.id === ticketId);
        if (idx !== -1) {
            tickets[idx].status = "Cancelled";
            this.saveTickets(tickets);
            this.logAction(user.name, user.role, "Hủy ticket hỗ trợ", ticketId, "Khách hàng chủ động hủy yêu cầu trước khi xử lý.");
            return true;
        }
        return false;
    },
    
    // Add Chatter Message
    addChatter: function(ticketId, message, user) {
        const tickets = this.getTickets();
        const idx = tickets.findIndex(t => t.id === ticketId);
        if (idx !== -1) {
            tickets[idx].chatter.unshift({
                user: user.name,
                role: user.role,
                date: new Date().toISOString(),
                content: message
            });
            this.saveTickets(tickets);
            this.logAction(user.name, user.role, "Thêm ghi chú/Chatter", ticketId, `Nội dung: ${message.slice(0, 50)}...`);
            return true;
        }
        return false;
    },
    
    // Create Service Fee Invoice
    addInvoice: function(invoice, user) {
        const invoices = this.getInvoices();
        invoices.unshift(invoice);
        this.saveInvoices(invoices);
        
        // Link invoice to ticket
        const tickets = this.getTickets();
        const tIdx = tickets.findIndex(t => t.id === invoice.ticketId);
        if (tIdx !== -1) {
            tickets[tIdx].invoiceId = invoice.id;
            this.saveTickets(tickets);
        }
        
        this.logAction(user.name, user.role, "Lập hóa đơn dịch vụ", invoice.ticketId, `Lập hóa đơn ${invoice.id} thu phí số tiền ${invoice.amount.toLocaleString('vi-VN')} VND.`);
    },
    
    // Pay Invoice
    payInvoice: function(invoiceId, user) {
        const invoices = this.getInvoices();
        const idx = invoices.findIndex(inv => inv.id === invoiceId);
        if (idx !== -1) {
            invoices[idx].status = "Đã thanh toán";
            this.saveInvoices(invoices);
            this.logAction(user.name, user.role, "Thanh toán hóa đơn", invoices[idx].ticketId, `Thanh toán thành công hóa đơn ${invoiceId}.`);
            return true;
        }
        return false;
    },
    
    // Submit Feedback
    addFeedback: function(ticketId, rating, comment, user) {
        const tickets = this.getTickets();
        const idx = tickets.findIndex(t => t.id === ticketId);
        if (idx !== -1) {
            tickets[idx].feedback = {
                rating: parseInt(rating),
                comment: comment,
                date: new Date().toISOString()
            };
            this.saveTickets(tickets);
            this.logAction(user.name, user.role, "Gửi phản hồi dịch vụ", ticketId, `Đánh giá ${rating} sao với bình luận: "${comment.slice(0, 30)}..."`);
            return true;
        }
        return false;
    },

    getNotifications: function() {
        return JSON.parse(localStorage.getItem('tcb_notifications')) || [];
    },
    
    addNotification: function(notif) {
        const notifs = this.getNotifications();
        notif.id = 'NOTIF-' + Date.now();
        notif.date = new Date().toISOString();
        notif.read = false;
        notifs.unshift(notif);
        localStorage.setItem('tcb_notifications', JSON.stringify(notifs));
    }
};

// Expose globally
window.TCBData = TCBData;
