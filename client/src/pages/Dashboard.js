import API_URL from '../api';
import React, { useState, useEffect } from 'react';
import { 
  Users, 
  UserCheck, 
  UserX, 
  Calendar, 
  FileClock, 
  Building2, 
  Activity, 
  AlertCircle 
} from 'lucide-react';
import { Doughnut, Line } from 'react-chartjs-2';
import { 
  Chart as ChartJS, 
  CategoryScale, 
  LinearScale, 
  PointElement, 
  LineElement, 
  ArcElement, 
  Title, 
  Tooltip, 
  Legend 
} from 'chart.js';
// Register ChartJS modules
ChartJS.register(
  CategoryScale, 
  LinearScale, 
  PointElement, 
  LineElement, 
  ArcElement, 
  Title, 
  Tooltip, 
  Legend
);

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const token = localStorage.getItem('token');

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const response = await fetch(`${API_URL}/api/dashboard/stats`, {
  headers: { 'Authorization': `Bearer ${token}` }
});
        const result = await response.json();
        
        if (!response.ok) {
          throw new Error(result.message || 'Failed to fetch dashboard data.');
        }
        setStats(result.data);
      } catch (err) {
        setError(err.message || 'Error connecting to server.');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [token]);

  if (loading) {
    return <div style={{ padding: '24px', textAlign: 'center' }}>Loading dashboard analytics...</div>;
  }

  if (error) {
    return (
      <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'center' }}>
        <AlertCircle size={40} style={{ color: 'var(--danger)' }} />
        <p style={{ color: 'var(--danger)', fontWeight: 'bold' }}>{error}</p>
        <p style={{ fontSize: '13px', color: 'var(--text-muted)', textAlign: 'center' }}>
          Please make sure the MySQL database server is running and the database seeder has been executed.
        </p>
      </div>
    );
  }

  const { counts, attendanceBreakdown, growthData, recentActivities } = stats;

  // Chart 1: Attendance Breakdown Doughnut Chart
  // Map attendance statuses to standard labels
  const attendanceLabels = ['Present', 'Absent', 'Late', 'Half Day'];
  const attendanceCounts = attendanceLabels.map(label => {
    const found = attendanceBreakdown.find(item => item.status === label);
    return found ? found.count : 0;
  });
  const recentAttendanceTotal = attendanceCounts.reduce((total, count) => total + Number(count), 0);

  const doughnutData = {
    labels: attendanceLabels,
    datasets: [
      {
        data: attendanceCounts,
        backgroundColor: [
          '#10b981', // Present (Green)
          '#ef4444', // Absent (Red)
          '#ea580c', // Late (Orange)
          '#f59e0b'  // Half Day (Yellow)
        ],
        borderWidth: 2,
        borderColor: '#ffffff',
      },
    ],
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: { boxWidth: 12, font: { family: 'Inter', size: 12 } }
      }
    }
  };

  // Chart 2: Employee Growth Line Chart
  const growthLabels = growthData.map(d => d.month);
  const growthCounts = growthData.map(d => d.count);
  
  // Calculate cumulative growth counts
  let cumulative = 0;
  const growthCumulativeCounts = growthCounts.map(count => {
    cumulative += count;
    return cumulative;
  });

  const lineData = {
    labels: growthLabels,
    datasets: [
      {
        label: 'Total Headcount',
        data: growthCumulativeCounts,
        fill: false,
        borderColor: '#1e40af',
        tension: 0.3,
        pointBackgroundColor: '#1e40af',
        pointHoverRadius: 6
      }
    ]
  };

  const lineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false }
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: { stepSize: 5 }
      }
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Enterprise Dashboard</h1>
        <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
          System live status as of {new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      {/* Stats Counter Row */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-info">
            <h3>Total Active Employees</h3>
            <p>{counts.totalEmployees}</p>
          </div>
          <div className="stat-icon primary">
            <Users size={20} />
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <h3>Present Today</h3>
            <p>{counts.presentToday}</p>
          </div>
          <div className="stat-icon success">
            <UserCheck size={20} />
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <h3>Absent Today</h3>
            <p>{counts.absentToday}</p>
          </div>
          <div className="stat-icon danger">
            <UserX size={20} />
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <h3>Employees on Leave</h3>
            <p>{counts.onLeaveToday}</p>
          </div>
          <div className="stat-icon info">
            <Calendar size={20} />
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <h3>Pending Leave Requests</h3>
            <p>{counts.pendingLeaves}</p>
          </div>
          <div className="stat-icon warning">
            <FileClock size={20} />
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <h3>Total Departments</h3>
            <p>{counts.totalDepartments}</p>
          </div>
          <div className="stat-icon primary">
            <Building2 size={20} />
          </div>
        </div>
      </div>

      {/* Chart Section */}
      <div className="charts-grid">
        <div className="chart-card">
          <h3 className="chart-card-title">Attendance Mix (Last 30 Days)</h3>
          <div style={{ height: '240px', position: 'relative' }}>
            {recentAttendanceTotal === 0 ? (
              <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px', color: 'var(--text-muted)' }}>
                No attendance records in the last 30 days.
              </div>
            ) : (
              <Doughnut data={doughnutData} options={doughnutOptions} />
            )}
          </div>
        </div>

        <div className="chart-card">
          <h3 className="chart-card-title">Employee Headcount Trend</h3>
          <div style={{ height: '240px', position: 'relative' }}>
            <Line data={lineData} options={lineOptions} />
          </div>
        </div>
      </div>

      {/* Bottom Layout - Recent Activities & Quick Logs */}
      <div className="dashboard-details-grid">
        <div className="details-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <Activity size={18} style={{ color: 'var(--primary)' }} />
            <h3 style={{ fontSize: '16px', fontWeight: '600' }}>Recent Portal Activities</h3>
          </div>
          
          <div className="activity-list">
            {recentActivities.length === 0 ? (
              <div style={{ padding: '20px 0', fontSize: '13px', color: 'var(--text-muted)' }}>
                No recorded operations in this session.
              </div>
            ) : (
              recentActivities.map((act, idx) => (
                <div key={idx} className="activity-item">
                  <div className="activity-icon-bullet"></div>
                  <span className="activity-text">{act.activity}</span>
                  <span className="activity-time">{new Date(act.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="details-card">
          <h3 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '16px' }}>Quick Support</h3>
          <p style={{ fontSize: '13.5px', color: 'var(--text-muted)', marginBottom: '12px' }}>
            For corporate IT support or database resets, email: <span style={{ color: 'var(--primary)', fontWeight: '500' }}>support@nexuscorp.com</span>
          </p>
          <div style={{ padding: '12px', backgroundColor: 'var(--light)', borderRadius: 'var(--radius-sm)', fontSize: '12px' }}>
            <span style={{ fontWeight: 'bold' }}>Default Password Warning:</span>
            <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>
              All new employees default to password <strong>password123</strong>. Advise team members to change passwords on first login inside profile settings.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
