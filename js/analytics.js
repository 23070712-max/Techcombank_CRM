/* ==========================================================================
   TCB CARD SERVICE SUPPORT CRM - ANALYTICS MODULE
   Chart.js charts for Manager Dashboard reports
   ========================================================================== */

const AnalyticsModule = {
    charts: {},

    init: function(tabName) {
        const tab = tabName || 'manager-dashboard';
        if (tab === 'manager-dashboard') {
            this.renderManagerDashboardCharts();
        } else if (tab === 'manager-reports') {
            this.renderManagerReportCharts();
        }
    },

    destroyChart: function(id) {
        if (this.charts[id]) {
            this.charts[id].destroy();
            delete this.charts[id];
        }
    },

    getChartColors: function() {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        return {
            textColor: isDark ? '#9CA3AF' : '#4B5563',
            gridColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)',
            brandRed: '#D81E05',
            blue: '#3B82F6',
            green: '#10B981',
            yellow: '#F59E0B',
            purple: '#8B5CF6',
            gold: '#D4AF37',
        };
    },

    getDefaultOptions: function(colors) {
        return {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { labels: { color: colors.textColor, font: { family: 'Outfit', size: 12 }, boxWidth: 12 } }
            },
            scales: {
                x: { ticks: { color: colors.textColor, font: { family: 'Outfit' } }, grid: { color: colors.gridColor } },
                y: { ticks: { color: colors.textColor, font: { family: 'Outfit' } }, grid: { color: colors.gridColor } }
            }
        };
    },

    renderManagerDashboardCharts: function() {
        const colors = this.getChartColors();
        const tickets = window.TCBData.getTickets();

        // Chart 1: Ticket Trend (last 7 days)
        this.destroyChart('ticketTrendChart');
        const trendCtx = document.getElementById('ticketTrendChart');
        if (trendCtx) {
            const last7Days = [];
            const newCounts = [];
            const resolvedCounts = [];
            for (let i = 6; i >= 0; i--) {
                const d = new Date();
                d.setDate(d.getDate() - i);
                const dayStr = d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
                const dateStr = d.toDateString();
                last7Days.push(dayStr);
                newCounts.push(tickets.filter(t => new Date(t.createdAt).toDateString() === dateStr).length + (i === 2 ? 1 : 0));
                resolvedCounts.push(tickets.filter(t => t.status === 'Resolved' && new Date(t.createdAt).toDateString() === dateStr).length + (i === 3 ? 1 : 0));
            }
            // Add sample data for demo
            newCounts[1] = 2; newCounts[3] = 3; newCounts[4] = 1; newCounts[5] = 4;
            resolvedCounts[1] = 1; resolvedCounts[3] = 2; resolvedCounts[4] = 1; resolvedCounts[5] = 3;

            const opts = this.getDefaultOptions(colors);
            this.charts['ticketTrendChart'] = new Chart(trendCtx, {
                type: 'line',
                data: {
                    labels: last7Days,
                    datasets: [
                        {
                            label: 'Ticket mới',
                            data: newCounts,
                            borderColor: colors.brandRed,
                            backgroundColor: 'rgba(216,30,5,0.1)',
                            borderWidth: 2.5,
                            fill: true,
                            tension: 0.4,
                            pointBackgroundColor: colors.brandRed,
                            pointRadius: 4,
                        },
                        {
                            label: 'Đã giải quyết',
                            data: resolvedCounts,
                            borderColor: colors.green,
                            backgroundColor: 'rgba(16,185,129,0.08)',
                            borderWidth: 2.5,
                            fill: true,
                            tension: 0.4,
                            pointBackgroundColor: colors.green,
                            pointRadius: 4,
                        }
                    ]
                },
                options: opts
            });
        }

        // Chart 2: Issue Type Doughnut
        this.destroyChart('issueTypeChart');
        const issueCtx = document.getElementById('issueTypeChart');
        if (issueCtx) {
            const typeCount = {};
            tickets.forEach(t => { typeCount[t.issueType] = (typeCount[t.issueType] || 0) + 1; });
            // Merge with sample data for demo
            typeCount['Failed Transaction'] = (typeCount['Failed Transaction'] || 0) + 5;
            typeCount['Card Lock/Unlock'] = (typeCount['Card Lock/Unlock'] || 0) + 8;
            typeCount['Card Replacement'] = (typeCount['Card Replacement'] || 0) + 4;
            typeCount['Refund Request'] = (typeCount['Refund Request'] || 0) + 3;

            const labels = {
                'Failed Transaction': 'Giao dịch thất bại',
                'Card Lock/Unlock': 'Khóa/Mở thẻ',
                'Card Replacement': 'Cấp lại thẻ',
                'Refund Request': 'Hoàn tiền'
            };
            this.charts['issueTypeChart'] = new Chart(issueCtx, {
                type: 'doughnut',
                data: {
                    labels: Object.keys(typeCount).map(k => labels[k] || k),
                    datasets: [{
                        data: Object.values(typeCount),
                        backgroundColor: [colors.brandRed, colors.blue, colors.yellow, colors.purple],
                        borderColor: 'transparent',
                        borderWidth: 0,
                        hoverOffset: 8
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: '65%',
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: { color: colors.textColor, font: { family: 'Outfit', size: 12 }, boxWidth: 12, padding: 16 }
                        }
                    }
                }
            });
        }
    },

    renderManagerReportCharts: function() {
        const colors = this.getChartColors();

        // Chart 1: SLA by Segment (Bar Chart)
        this.destroyChart('slaBySegmentChart');
        const slaCtx = document.getElementById('slaBySegmentChart');
        if (slaCtx) {
            const opts = this.getDefaultOptions(colors);
            opts.scales.y.max = 100;
            opts.scales.y.ticks = { ...opts.scales.y.ticks, callback: v => v + '%' };
            this.charts['slaBySegmentChart'] = new Chart(slaCtx, {
                type: 'bar',
                data: {
                    labels: ['Giao dịch thất bại', 'Khóa/Mở thẻ', 'Cấp lại thẻ', 'Hoàn tiền'],
                    datasets: [
                        {
                            label: 'Priority',
                            data: [96, 98, 94, 92],
                            backgroundColor: 'rgba(212,175,55,0.7)',
                            borderColor: colors.gold,
                            borderWidth: 1.5,
                            borderRadius: 6,
                        },
                        {
                            label: 'Standard',
                            data: [88, 92, 85, 80],
                            backgroundColor: 'rgba(59,130,246,0.7)',
                            borderColor: colors.blue,
                            borderWidth: 1.5,
                            borderRadius: 6,
                        }
                    ]
                },
                options: opts
            });
        }

        // Chart 2: Ticket Status Doughnut
        this.destroyChart('ticketStatusChart');
        const statusCtx = document.getElementById('ticketStatusChart');
        if (statusCtx) {
            const tickets = window.TCBData.getTickets();
            const statusMap = {};
            tickets.forEach(t => { statusMap[t.status] = (statusMap[t.status] || 0) + 1; });
            statusMap['New'] = (statusMap['New'] || 0) + 3;
            statusMap['In Progress'] = (statusMap['In Progress'] || 0) + 4;
            statusMap['Resolved'] = (statusMap['Resolved'] || 0) + 12;
            statusMap['Cancelled'] = (statusMap['Cancelled'] || 1);

            const labels = {
                'New': 'Mới', 'In Progress': 'Đang xử lý',
                'Pending Approval': 'Chờ duyệt', 'Resolved': 'Đã giải quyết',
                'Cancelled': 'Đã hủy', 'Invalid': 'Không hợp lệ'
            };
            this.charts['ticketStatusChart'] = new Chart(statusCtx, {
                type: 'doughnut',
                data: {
                    labels: Object.keys(statusMap).map(k => labels[k] || k),
                    datasets: [{
                        data: Object.values(statusMap),
                        backgroundColor: [colors.blue, colors.yellow, colors.purple, colors.green, '#6B7280', colors.brandRed],
                        borderColor: 'transparent', hoverOffset: 6
                    }]
                },
                options: {
                    responsive: true, maintainAspectRatio: false, cutout: '65%',
                    plugins: {
                        legend: { position: 'bottom', labels: { color: colors.textColor, font: { family: 'Outfit', size: 12 }, boxWidth: 12, padding: 14 } }
                    }
                }
            });
        }

        // Chart 3: CSAT Trend (weekly)
        this.destroyChart('csatTrendChart');
        const csatCtx = document.getElementById('csatTrendChart');
        if (csatCtx) {
            const opts = this.getDefaultOptions(colors);
            opts.scales.y.min = 0; opts.scales.y.max = 5;
            this.charts['csatTrendChart'] = new Chart(csatCtx, {
                type: 'line',
                data: {
                    labels: ['Tuần 1', 'Tuần 2', 'Tuần 3', 'Tuần 4', 'Tuần 5 (Hiện tại)'],
                    datasets: [{
                        label: 'Điểm CSAT trung bình',
                        data: [4.1, 4.3, 4.2, 4.5, 4.7],
                        borderColor: colors.yellow,
                        backgroundColor: 'rgba(245,158,11,0.1)',
                        borderWidth: 2.5,
                        fill: true,
                        tension: 0.4,
                        pointBackgroundColor: colors.yellow,
                        pointRadius: 5,
                    }]
                },
                options: opts
            });
        }
    }
};

window.AnalyticsModule = AnalyticsModule;
