import { useCallback, useEffect, useState } from 'react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip,
  CartesianGrid, PieChart, Pie, Cell, Legend
} from 'recharts';
import {
  BarChart3, Code2, Briefcase, CheckCircle2, MessageSquare,
  AlertCircle, RefreshCw
} from 'lucide-react';
import { analyticsApi } from '../../api';
import StatCard from '../../components/ui/StatCard';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import { PageLoader } from '../../components/ui/Loader';
import './Analytics.css';

const DIFFICULTY_COLORS = {
  Easy: '#10b981',
  Medium: '#f59e0b',
  Hard: '#ef4444',
};

const PIPELINE_ORDER = ['Wishlist', 'Applied', 'OA', 'Interview', 'Offered', 'Rejected'];

export default function Analytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await analyticsApi.getOverview();
      setData(res.data);
    } catch (err) {
      setError(err.message || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  if (loading) {
    return (
      <div className="page-container">
        <PageLoader />
      </div>
    );
  }

  const dsa = data?.dsa || { total: 0, solved: 0, revisit: 0, byDifficulty: [], byTopic: [] };
  const jobs = data?.jobs || { total: 0, byStatus: [] };
  const tasks = data?.tasks || { total: 0, completed: 0, byTopic: [] };
  const interview = data?.interview || { total: 0, revised: 0, bySubject: [] };

  const dsaTopicData = (dsa.byTopic || []).map((t) => ({
    topic: t._id,
    Total: t.total,
    Solved: t.solved,
  }));

  const difficultyData = ['Easy', 'Medium', 'Hard']
    .map((diff) => {
      const match = (dsa.byDifficulty || []).find((d) => d._id === diff);
      return { name: diff, value: match?.total || 0, solved: match?.solved || 0 };
    })
    .filter((d) => d.value > 0);

  const jobMap = Object.fromEntries((jobs.byStatus || []).map((s) => [s._id, s.count]));
  const pipelineData = PIPELINE_ORDER.map((stage) => ({
    stage,
    Applications: jobMap[stage] || 0,
  }));

  const subjectData = (interview.bySubject || []).map((s) => ({
    subject: s._id,
    Total: s.total,
    Revised: s.revised,
  }));

  const taskTopicData = (tasks.byTopic || []).map((t) => ({
    category: t._id,
    Total: t.total,
    Completed: t.completed,
  }));

  const dsaRate = dsa.total ? Math.round((dsa.solved / dsa.total) * 100) : 0;
  const taskRate = tasks.total ? Math.round((tasks.completed / tasks.total) * 100) : 0;
  const interviewRate = interview.total ? Math.round((interview.revised / interview.total) * 100) : 0;
  const interviewConversion = jobs.total
    ? Math.round((((jobMap.Interview || 0) + (jobMap.Offered || 0)) / jobs.total) * 100)
    : 0;

  const hasAnyData = dsa.total + jobs.total + tasks.total + interview.total > 0;

  return (
    <div className="page-container fade-in">
      <div className="page-header-row">
        <div className="page-header">
          <h2 className="page-title">Analytics</h2>
          <p className="page-subtitle">Real-time insights computed from your PrepTrack database</p>
        </div>
        <Button variant="secondary" icon={RefreshCw} onClick={loadAnalytics}>Refresh</Button>
      </div>

      {error && (
        <div className="error-banner" role="alert">
          <span><AlertCircle size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />{error}</span>
          <Button size="sm" variant="secondary" icon={RefreshCw} onClick={loadAnalytics}>Retry</Button>
        </div>
      )}

      <div className="stats-grid">
        <StatCard label="DSA Solve Rate" value={`${dsaRate}%`} sublabel={`${dsa.solved} of ${dsa.total} solved`} icon={Code2} iconBg="primary" />
        <StatCard label="Interview Conversion" value={`${interviewConversion}%`} sublabel={`${(jobMap.Interview || 0) + (jobMap.Offered || 0)} reached interview/offer`} icon={Briefcase} iconBg="accent" />
        <StatCard label="Study Completion" value={`${taskRate}%`} sublabel={`${tasks.completed} of ${tasks.total} tasks done`} icon={CheckCircle2} iconBg="success" />
        <StatCard label="Prep Readiness" value={`${interviewRate}%`} sublabel={`${interview.revised} of ${interview.total} Qs revised`} icon={MessageSquare} iconBg="warning" />
      </div>

      {!hasAnyData ? (
        <EmptyState
          icon={BarChart3}
          title="No preparation data yet"
          description="Add problems, job applications, study tasks, or interview questions to unlock live charts and insights."
        />
      ) : (
        <div className="analytics__grid">
          <Card className="analytics__chart-card">
            <h3 className="analytics__chart-title">DSA Progress by Topic</h3>
            {dsaTopicData.length === 0 ? (
              <p className="analytics__empty">Add DSA problems to see topic breakdown.</p>
            ) : (
              <div className="analytics__chart-box">
                <ResponsiveContainer width="100%" height={270}>
                  <BarChart data={dsaTopicData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="topic" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="Total" fill="#818cf8" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="Solved" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          <Card className="analytics__chart-card">
            <h3 className="analytics__chart-title">DSA Difficulty Distribution</h3>
            {difficultyData.length === 0 ? (
              <p className="analytics__empty">Add DSA problems to see difficulty mix.</p>
            ) : (
              <div className="analytics__chart-box">
                <ResponsiveContainer width="100%" height={270}>
                  <PieChart>
                    <Pie
                      data={difficultyData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={90}
                      paddingAngle={4}
                      label
                    >
                      {difficultyData.map((entry) => (
                        <Cell key={entry.name} fill={DIFFICULTY_COLORS[entry.name] || '#4f46e5'} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          <Card className="analytics__chart-card">
            <h3 className="analytics__chart-title">Job Application Pipeline</h3>
            {jobs.total === 0 ? (
              <p className="analytics__empty">Log job applications to track your funnel.</p>
            ) : (
              <div className="analytics__chart-box">
                <ResponsiveContainer width="100%" height={270}>
                  <BarChart data={pipelineData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="stage" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="Applications" fill="#06b6d4" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          <Card className="analytics__chart-card">
            <h3 className="analytics__chart-title">Interview Prep &amp; Study Coverage</h3>
            {subjectData.length === 0 && taskTopicData.length === 0 ? (
              <p className="analytics__empty">Add interview questions or study tasks to view subject coverage.</p>
            ) : (
              <div className="analytics__chart-box">
                <ResponsiveContainer width="100%" height={270}>
                  <BarChart data={subjectData.length > 0 ? subjectData : taskTopicData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey={subjectData.length > 0 ? 'subject' : 'category'} tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="Total" fill="#d1d5db" radius={[6, 6, 0, 0]} />
                    <Bar
                      dataKey={subjectData.length > 0 ? 'Revised' : 'Completed'}
                      fill="#10b981"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
