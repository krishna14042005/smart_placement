import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight, ArrowUpRight, Award, Bell, BriefcaseBusiness, Building2,
  CalendarClock, Check, ChevronDown, CircleHelp, FileText, Filter, LayoutDashboard, LogOut,
  MapPin, Menu, Pencil, Plus, Search, Settings2, Sparkles, Trash2, Users, X,
} from 'lucide-react';
import { api, openResume, uploadResume } from './api.js';

const initialForm = { fullName: '', email: '', password: '', role: 'student', companyName: '' };
const navItems = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'opportunities', label: 'Opportunities', icon: BriefcaseBusiness },
  { id: 'applications', label: 'Applications', icon: FileText },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'profile', label: 'My profile', icon: Users, studentOnly: true },
];
const statusLabels = {
  applied: 'Applied',
  shortlisted: 'Shortlisted',
  interview: 'Interview',
  selected: 'Selected',
  rejected: 'Not selected',
};
const createOpportunityForm = () => ({
  title: '', type: 'Internship', location: '', workMode: 'Hybrid', description: '',
  salary: '', salaryMin: '', departments: '', minimumCgpa: '0', graduationYear: '', skills: '', deadline: '',
});

function dateLabel(date) {
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(date));
}

function App() {
  const [token, setToken] = useState(() => localStorage.getItem('placement_token') || '');
  const [user, setUser] = useState(null);
  const [page, setPage] = useState('overview');
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState(initialForm);
  const [authError, setAuthError] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All types');
  const [searchFilters, setSearchFilters] = useState({ company: '', location: '', skills: '', minSalary: '' });
  const [opportunities, setOpportunities] = useState([]);
  const [applications, setApplications] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [stats, setStats] = useState(null);
  const [profile, setProfile] = useState(null);
  const [showPostForm, setShowPostForm] = useState(false);
  const [editingOpportunity, setEditingOpportunity] = useState(null);
  const [showInterviewForm, setShowInterviewForm] = useState(false);
  const [interviewTarget, setInterviewTarget] = useState(null);
  const [interviewForm, setInterviewForm] = useState({ scheduledAt: '', mode: 'Online', location: '', notes: '' });
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [postForm, setPostForm] = useState(createOpportunityForm);
  const [dataError, setDataError] = useState('');

  const signedIn = Boolean(token && user);
  const isStudent = user?.role === 'student';
  const isRecruiter = user?.role === 'recruiter';
  const displayName = user?.fullName?.split(' ')[0] || 'there';

  const loadData = useCallback(async (currentToken, currentUser) => {
    setDataError('');
    try {
      const jobsParams = new URLSearchParams();
      if (search.trim()) jobsParams.set('search', search.trim());
      if (typeFilter !== 'All types') jobsParams.set('type', typeFilter);
      Object.entries(searchFilters).forEach(([key, value]) => {
        if (String(value).trim()) jobsParams.set(key, String(value).trim());
      });
      const jobsPath = `/opportunities${jobsParams.size ? `?${jobsParams}` : ''}`;
      const jobsRequest = api(jobsPath, { token: currentToken || undefined });
      if (!currentToken || !currentUser) {
        const jobs = await jobsRequest;
        setOpportunities(jobs.opportunities);
        return;
      }

      const requests = [jobsRequest];
      if (currentUser.role === 'student') {
        requests.push(api('/applications/mine', { token: currentToken }), api('/profile', { token: currentToken }));
      } else {
        requests.push(api('/applications/managed', { token: currentToken }), api('/opportunities/mine', { token: currentToken }));
      }
      requests.push(api('/notifications', { token: currentToken }));
      if (currentUser.role === 'admin') requests.push(api('/analytics', { token: currentToken }));
      const [jobs, userData, profileOrJobs, notificationData, analytics] = await Promise.all(requests);
      setOpportunities(currentUser.role === 'student' ? jobs.opportunities : profileOrJobs.opportunities);
      setApplications(userData.applications);
      setNotifications(notificationData.notifications);
      setUnreadCount(notificationData.unreadCount);
      if (currentUser.role === 'student') setProfile(profileOrJobs.profile);
      if (currentUser.role === 'admin') setStats(analytics.stats);
    } catch (error) {
      setDataError(error.message);
    }
  }, [search, typeFilter, searchFilters]);

  useEffect(() => {
    let active = true;
    async function restoreSession() {
      if (!token) {
        setUser(null);
        return;
      }
      try {
        const { user: restoredUser } = await api('/auth/me', { token });
        if (!active) return;
        setUser(restoredUser);
      } catch {
        if (!active) return;
        localStorage.removeItem('placement_token');
        setToken('');
        setUser(null);
      }
    }
    restoreSession();
    return () => { active = false; };
  }, [token]);

  useEffect(() => {
    if (token && !user) return undefined;
    const timer = window.setTimeout(() => loadData(token, user), 200);
    return () => window.clearTimeout(timer);
  }, [search, typeFilter, searchFilters, token, user, loadData]);

  const myApplications = useMemo(() => applications, [applications]);
  const applicationStats = useMemo(() => ({
    applied: myApplications.length,
    inProgress: myApplications.filter((application) => ['shortlisted', 'interview'].includes(application.status)).length,
    selected: myApplications.filter((application) => application.status === 'selected').length,
  }), [myApplications]);

  async function submitAuth(event) {
    event.preventDefault();
    setBusy(true);
    setAuthError('');
    try {
      const endpoint = authMode === 'login' ? '/auth/login' : '/auth/register';
      const payload = await api(endpoint, {
        method: 'POST',
        body: JSON.stringify(authMode === 'login'
          ? { email: authForm.email, password: authForm.password }
          : authForm),
      });
      localStorage.setItem('placement_token', payload.token);
      setToken(payload.token);
      setUser(payload.user);
      setPage('overview');
      setNotice(`Welcome${payload.user.fullName ? `, ${payload.user.fullName.split(' ')[0]}` : ''}!`);
    } catch (error) {
      setAuthError(error.message);
    } finally {
      setBusy(false);
    }
  }

  function signOut() {
    localStorage.removeItem('placement_token');
    setToken('');
    setUser(null);
    setApplications([]);
    setProfile(null);
    setNotifications([]);
    setUnreadCount(0);
    setPage('overview');
    setNotice('You have signed out.');
  }

  async function applyToJob(opportunityId) {
    try {
      await api(`/applications/${opportunityId}`, { method: 'POST', token });
      setNotice('Application submitted. You can track updates in Applications.');
      await loadData(token, user);
    } catch (error) {
      setNotice(error.message);
    }
  }

  async function saveProfile(event) {
    event.preventDefault();
    setBusy(true);
    try {
      const { profile: savedProfile } = await api('/profile', {
        method: 'PATCH',
        token,
        body: JSON.stringify(profile),
      });
      setProfile(savedProfile);
      setUser((previous) => ({ ...previous, ...savedProfile }));
      setNotice('Your profile has been saved.');
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function onResumeChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const result = await uploadResume(file, token);
      setProfile(result.profile);
      setUser((previous) => ({ ...previous, resumeUrl: result.resumeUrl }));
      setNotice('Resume uploaded successfully.');
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
      event.target.value = '';
    }
  }

  async function viewResume(resumePath) {
    try {
      await openResume(resumePath, token);
    } catch (error) {
      setNotice(error.message);
    }
  }

  async function createOpportunity(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await api(editingOpportunity ? `/opportunities/${editingOpportunity._id}` : '/opportunities', {
        method: editingOpportunity ? 'PATCH' : 'POST',
        token,
        body: JSON.stringify(postForm),
      });
      setShowPostForm(false);
      setEditingOpportunity(null);
      setPostForm(createOpportunityForm());
      setNotice(editingOpportunity ? 'Opportunity updated.' : 'Opportunity published.');
      await loadData(token, user);
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function updateApplicationStatus(applicationId, status) {
    try {
      await api(`/applications/${applicationId}/status`, { method: 'PATCH', token, body: JSON.stringify({ status }) });
      setNotice('Applicant status updated.');
      await loadData(token, user);
    } catch (error) {
      setNotice(error.message);
    }
  }

  function openInterviewForm(application) {
    setInterviewTarget(application);
    setInterviewForm({ scheduledAt: '', mode: 'Online', location: '', notes: '' });
    setShowInterviewForm(true);
  }

  async function scheduleInterview(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await api(`/applications/${interviewTarget._id}/interview`, {
        method: 'PUT',
        token,
        body: JSON.stringify(interviewForm),
      });
      setShowInterviewForm(false);
      setInterviewTarget(null);
      setNotice('Interview scheduled and the candidate has been notified.');
      await loadData(token, user);
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function markNotificationRead(notification) {
    try {
      if (!notification.readAt) {
        await api(`/notifications/${notification._id}/read`, { method: 'PATCH', token });
        setNotifications((previous) => previous.map((item) => (
          item._id === notification._id ? { ...item, readAt: new Date().toISOString() } : item
        )));
        setUnreadCount((previous) => Math.max(0, previous - 1));
      }
      setNotificationsOpen(false);
      if (notification.link) changePage(notification.link);
    } catch (error) {
      setNotice(error.message);
    }
  }

  async function markAllNotificationsRead() {
    try {
      await api('/notifications/read-all', { method: 'PATCH', token });
      setNotifications((previous) => previous.map((item) => ({ ...item, readAt: item.readAt || new Date().toISOString() })));
      setUnreadCount(0);
    } catch (error) {
      setNotice(error.message);
    }
  }

  async function closeOpportunity(opportunityId) {
    try {
      await api(`/opportunities/${opportunityId}`, { method: 'PATCH', token, body: JSON.stringify({ status: 'closed' }) });
      setNotice('Opportunity closed.');
      await loadData(token, user);
    } catch (error) {
      setNotice(error.message);
    }
  }

  async function reopenOpportunity(opportunityId) {
    try {
      await api(`/opportunities/${opportunityId}`, { method: 'PATCH', token, body: JSON.stringify({ status: 'open' }) });
      setNotice('Opportunity reopened.');
      await loadData(token, user);
    } catch (error) {
      setNotice(error.message);
    }
  }

  function editOpportunity(opportunity) {
    setEditingOpportunity(opportunity);
    setPostForm({
      title: opportunity.title,
      type: opportunity.type,
      location: opportunity.location,
      workMode: opportunity.workMode,
      description: opportunity.description,
      salary: opportunity.salary === 'Not specified' ? '' : opportunity.salary,
      salaryMin: opportunity.salaryMin ?? '',
      departments: (opportunity.eligibility?.departments || []).join(', '),
      minimumCgpa: opportunity.eligibility?.minimumCgpa ?? 0,
      graduationYear: opportunity.eligibility?.graduationYear ?? '',
      skills: (opportunity.eligibility?.skills || []).join(', '),
      deadline: new Date(opportunity.deadline).toISOString().slice(0, 10),
    });
    setShowPostForm(true);
  }

  function openNewOpportunityForm() {
    setEditingOpportunity(null);
    setPostForm(createOpportunityForm());
    setShowPostForm(true);
  }

  async function deleteOpportunity(opportunity) {
    if (!window.confirm(`Delete "${opportunity.title}" and its applications? This cannot be undone.`)) return;
    try {
      await api(`/opportunities/${opportunity._id}`, { method: 'DELETE', token });
      setNotice('Opportunity and related applications deleted.');
      await loadData(token, user);
    } catch (error) {
      setNotice(error.message);
    }
  }

  function closeOpportunityForm() {
    setShowPostForm(false);
    setEditingOpportunity(null);
    setPostForm(createOpportunityForm());
  }

  function changePage(nextPage) {
    setPage(nextPage);
    setMobileNavOpen(false);
  }

  if (!signedIn) {
    return (
      <AuthScreen
        mode={authMode}
        form={authForm}
        busy={busy}
        error={authError || dataError}
        onModeChange={(mode) => { setAuthMode(mode); setAuthError(''); }}
        onChange={(field, value) => setAuthForm((previous) => ({ ...previous, [field]: value }))}
        onSubmit={submitAuth}
        onExplore={() => { setAuthMode('register'); setAuthForm((previous) => ({ ...previous, role: 'student' })); }}
      />
    );
  }

  const menuItems = navItems.filter((item) => !item.studentOnly || isStudent);
  const showWelcome = page === 'overview';

  return (
    <div className="app-shell">
      {mobileNavOpen && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />}
      <aside className={`sidebar ${mobileNavOpen ? 'sidebar-open' : ''}`}>
        <div className="brand"><div className="brand-mark"><Sparkles size={18} /></div><span>orbit<span className="brand-dot">.</span></span></div>
        <div className="workspace-label">WORKSPACE</div>
        <div className="workspace-switch"><span className="workspace-icon">S</span><span>{user.companyName || 'Campus Placement Office'}</span><ChevronDown size={15} /></div>
        <div className="nav-caption">MENU</div>
        <nav className="side-nav">
          {menuItems.map(({ id, label, icon: Icon }) => (
            <button key={id} className={`nav-link ${page === id ? 'active' : ''}`} onClick={() => changePage(id)}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
              {id === 'applications' && isStudent && myApplications.length > 0 && <span className="nav-count">{myApplications.length}</span>}
              {id === 'notifications' && unreadCount > 0 && <span className="nav-count">{unreadCount > 99 ? '99+' : unreadCount}</span>}
            </button>
          ))}
          {(isRecruiter || user.role === 'admin') && (
            <button className={`nav-link ${page === 'manage' ? 'active' : ''}`} onClick={() => changePage('manage')}>
              <Building2 size={18} strokeWidth={1.8} /><span>Manage roles</span>
            </button>
          )}
          {user.role === 'admin' && (
            <button className={`nav-link ${page === 'analytics' ? 'active' : ''}`} onClick={() => changePage('analytics')}>
              <Settings2 size={18} strokeWidth={1.8} /><span>Analytics</span>
            </button>
          )}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card"><div className="help-icon"><CircleHelp size={17} /></div><div><strong>Need a hand?</strong><span>We’re here to help.</span></div><ArrowRight size={15} /></div>
          <button className="profile-mini" onClick={() => isStudent && changePage('profile')}>
            <div className="avatar">{user.fullName?.slice(0, 1).toUpperCase()}</div>
            <div className="profile-mini-info"><strong>{user.fullName}</strong><span>{user.role}</span></div>
            <span className="logout-button" role="button" aria-label="Sign out" tabIndex={0} onClick={(event) => { event.stopPropagation(); signOut(); }} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') signOut(); }}><LogOut size={17} /></span>
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu" aria-label="Open navigation" onClick={() => setMobileNavOpen(true)}><Menu size={21} /></button>
          <div className="breadcrumbs"><span>Workspace</span><span className="crumb-slash">/</span><strong>{pageLabel(page)}</strong></div>
          <div className="topbar-actions">
            <label className="top-search"><Search size={17} /><input placeholder="Search opportunities..." value={search} onChange={(event) => setSearch(event.target.value)} /><kbd>⌘ K</kbd></label>
            <div className="notification-wrap">
              <button
                className="icon-button notification-button"
                aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
                aria-expanded={notificationsOpen}
                aria-haspopup="true"
                onClick={() => setNotificationsOpen((open) => !open)}
              >
                <Bell size={18} />
                <span className="notification-label">Notifications</span>
                {unreadCount > 0 && <span className="notification-count">{unreadCount > 99 ? '99+' : unreadCount}</span>}
              </button>
              {notificationsOpen && <NotificationPanel notifications={notifications} unreadCount={unreadCount} onRead={markNotificationRead} onReadAll={markAllNotificationsRead} />}
            </div>
            <div className="top-divider" />
            <div className="top-user"><div className="avatar avatar-small">{user.fullName?.slice(0, 1).toUpperCase()}</div><span>{displayName}</span><ChevronDown size={14} /></div>
          </div>
        </header>

        <div className="page-content">
          {notice && <div className="toast"><Check size={16} /><span>{notice}</span><button aria-label="Dismiss" onClick={() => setNotice('')}><X size={15} /></button></div>}
          {dataError && <div className="error-banner">{dataError}</div>}
          {showWelcome && (
            <div className="welcome-row">
              <div><div className="eyebrow"><span className="live-dot" /> YOUR CAREER, IN MOTION</div><h1>Good morning, {displayName}<span className="wave">✦</span></h1><p>Here’s what’s happening with your career journey today.</p></div>
              {(isRecruiter || user.role === 'admin') && <button className="button button-primary" onClick={openNewOpportunityForm}><Plus size={17} /> Post an opportunity</button>}
            </div>
          )}

          {page === 'overview' && (
            isStudent
              ? <StudentOverview applications={myApplications} opportunities={opportunities} stats={applicationStats} onPageChange={changePage} onApply={applyToJob} />
              : <TeamOverview user={user} applications={applications} opportunities={opportunities} stats={stats} onPageChange={changePage} onPost={openNewOpportunityForm} onStatusChange={updateApplicationStatus} />
          )}
          {page === 'opportunities' && (
            <OpportunityPage
              opportunities={opportunities}
              applications={myApplications}
              user={user}
              search={search}
              onSearch={setSearch}
              typeFilter={typeFilter}
              onTypeFilter={setTypeFilter}
              filters={searchFilters}
              onFilterChange={(field, value) => setSearchFilters((previous) => ({ ...previous, [field]: value }))}
              onApply={applyToJob}
              onPost={openNewOpportunityForm}
            />
          )}
          {page === 'applications' && (
            isStudent
              ? <StudentApplications applications={myApplications} />
              : <ManagedApplications applications={applications} onStatusChange={updateApplicationStatus} onViewResume={viewResume} onSchedule={openInterviewForm} />
          )}
          {page === 'notifications' && <NotificationsPage notifications={notifications} unreadCount={unreadCount} onRead={markNotificationRead} onReadAll={markAllNotificationsRead} />}
          {page === 'profile' && isStudent && profile && (
            <ProfilePage profile={profile} busy={busy} onChange={(field, value) => setProfile((previous) => ({ ...previous, [field]: value }))} onSave={saveProfile} onResume={onResumeChange} onViewResume={() => viewResume(profile.resumeUrl)} />
          )}
          {page === 'manage' && <ManageRoles opportunities={opportunities} applications={applications} onPost={openNewOpportunityForm} onEdit={editOpportunity} onDelete={deleteOpportunity} onClose={closeOpportunity} onOpenOpportunity={reopenOpportunity} onStatusChange={updateApplicationStatus} onViewResume={viewResume} onSchedule={openInterviewForm} />}
          {page === 'analytics' && user.role === 'admin' && <AnalyticsPage stats={stats} />}
        </div>
      </main>

      {showPostForm && <PostOpportunityModal form={postForm} editing={Boolean(editingOpportunity)} busy={busy} onChange={(field, value) => setPostForm((previous) => ({ ...previous, [field]: value }))} onClose={closeOpportunityForm} onSubmit={createOpportunity} />}
      {showInterviewForm && <InterviewModal application={interviewTarget} form={interviewForm} busy={busy} onChange={(field, value) => setInterviewForm((previous) => ({ ...previous, [field]: value }))} onClose={() => setShowInterviewForm(false)} onSubmit={scheduleInterview} />}
    </div>
  );
}

function pageLabel(page) {
  return ({ overview: 'Overview', opportunities: 'Opportunities', applications: 'Applications', notifications: 'Notifications', profile: 'My profile', manage: 'Manage roles', analytics: 'Analytics' })[page] || 'Overview';
}

function AuthScreen({ mode, form, busy, error, onModeChange, onChange, onSubmit, onExplore }) {
  const registering = mode === 'register';
  return (
    <div className="auth-page">
      <div className="auth-visual">
        <div className="auth-visual-top"><div className="brand brand-light"><div className="brand-mark"><Sparkles size={18} /></div><span>Smart Placement<span className="brand-dot">.</span></span></div><span className="auth-top-note"></span></div>
        <div className="auth-copy"><div className="eyebrow eyebrow-light"></div><h1>THE FUTURE<br />OF<br /><em> CAMPUS HIRING.</em></h1></div>
        <div className="auth-stats"><div><strong>1.2k<span>+</span></strong><small>career opportunities</small></div><div className="auth-stat-divider" /><div><strong>86<span>%</span></strong><small>placement success</small></div><div className="decor-orbit orbit-one" /><div className="decor-orbit orbit-two" /></div>
      </div>
      <div className="auth-panel">
        <div className="auth-panel-top"><span></span><button onClick={() => onModeChange(registering ? 'login' : 'register')}>{registering ? 'Sign in' : 'Create account'} <ArrowRight size={15} /></button></div>
        <div className="auth-form-wrap">
          <div className="auth-form-heading"><div className="auth-form-icon"><BriefcaseBusiness size={19} /></div><div className="eyebrow">WELCOME {registering ? 'ABOARD' : 'BACK'}</div><h2>{registering ? 'Create your account' : 'Sign in to your account'}</h2><p></p></div>
          <form className="auth-form" onSubmit={onSubmit}>
            {registering && <label>Full name<input required value={form.fullName} onChange={(event) => onChange('fullName', event.target.value)} placeholder="e.g. Alex Morgan" autoComplete="name" /></label>}
            <label>Email address<input type="email" required value={form.email} onChange={(event) => onChange('email', event.target.value)} placeholder="you@college.edu" autoComplete="email" /></label>
            <label>Password<input type="password" minLength="8" required value={form.password} onChange={(event) => onChange('password', event.target.value)} placeholder="At least 8 characters" autoComplete={registering ? 'new-password' : 'current-password'} /></label>
            {registering && <>
              <label>I am a<select value={form.role} onChange={(event) => onChange('role', event.target.value)}><option value="student">Student</option><option value="recruiter">Recruiter</option></select></label>
              {form.role === 'recruiter' && <label>Company name<input required value={form.companyName} onChange={(event) => onChange('companyName', event.target.value)} placeholder="Your organization" /></label>}
            </>}
            {error && <div className="form-error">{error}</div>}
            <button className="button button-primary auth-submit" disabled={busy}>{busy ? 'Please wait…' : registering ? 'Create account' : 'Sign in'} <ArrowRight size={17} /></button>
          </form>
          <div className="auth-footnote"><span></span></div>
        </div>
        <div className="auth-panel-footer"><span></span><span> <span className="footer-spark"></span></span></div>
      </div>
    </div>
  );
}

function MetricCard({ label, value, hint, icon: Icon, tone = 'violet', trend }) {
  return <div className="metric-card"><div className="metric-card-top"><span>{label}</span><span className={`metric-icon ${tone}`}><Icon size={17} /></span></div><div className="metric-value">{value}</div><div className="metric-foot"><span>{hint}</span>{trend && <span className="metric-trend"><ArrowUpRight size={13} /> {trend}</span>}</div></div>;
}

function StudentOverview({ applications, opportunities, stats, onPageChange, onApply }) {
  const appliedIds = new Set(applications.map((application) => application.opportunity?._id));
  const suggestions = opportunities.filter((job) => job.eligibilityResult?.eligible && !appliedIds.has(job._id)).slice(0, 3);
  const latest = applications.slice(0, 4);
  return (
    <>
      <div className="metrics-grid">
        <MetricCard label="Applications sent" value={stats.applied} hint="Across all opportunities" icon={FileText} />
        <MetricCard label="In progress" value={stats.inProgress} hint="Shortlisted or interviewing" icon={Sparkles} tone="peach" />
        <MetricCard label="Opportunities" value={opportunities.length} hint="Open roles to explore" icon={BriefcaseBusiness} tone="mint" />
        <MetricCard label="Offers received" value={stats.selected} hint="You’re making progress" icon={Check} tone="blue" />
      </div>
      <div className="dashboard-grid">
        <section className="content-card recommended-card">
          <div className="section-heading"><div><div className="eyebrow">CURATED FOR YOU</div><h2>Recommended opportunities</h2></div><button className="text-button" onClick={() => onPageChange('opportunities')}>View all <ArrowRight size={15} /></button></div>
          {suggestions.length ? <div className="recommend-list">{suggestions.map((job) => <OpportunityRow key={job._id} job={job} onApply={onApply} />)}</div> : <EmptyState title="No matches just yet" detail="Complete your profile to see opportunities that fit your skills." action={() => onPageChange('profile')} actionLabel="Complete profile" />}
        </section>
        <section className="content-card applications-card">
          <div className="section-heading"><div><div className="eyebrow">YOUR PIPELINE</div><h2>Recent applications</h2></div><button className="text-button" onClick={() => onPageChange('applications')}>See all <ArrowRight size={15} /></button></div>
          {latest.length ? <div className="pipeline-list">{latest.map((application) => <ApplicationRow key={application._id} application={application} />)}</div> : <EmptyState title="Your journey starts here" detail="Apply to an opportunity and keep track of every update." action={() => onPageChange('opportunities')} actionLabel="Explore roles" />}
        </section>
      </div>
      <div className="insight-strip"><div className="insight-symbol"><Sparkles size={19} /></div><div><strong>Small steps lead to big things.</strong><span>Keep your profile up to date to get matched with the right opportunities.</span></div><button onClick={() => onPageChange('profile')}>Update profile <ArrowRight size={15} /></button></div>
    </>
  );
}

function TeamOverview({ user, applications, opportunities, stats, onPageChange, onPost, onStatusChange }) {
  const activeJobs = opportunities.filter((job) => job.status === 'open');
  const pending = applications.filter((application) => application.status === 'applied').slice(0, 4);
  return (
    <>
      <div className="metrics-grid">
        <MetricCard label={user.role === 'admin' ? 'Total students' : 'Active opportunities'} value={user.role === 'admin' ? stats?.students ?? '—' : activeJobs.length} hint={user.role === 'admin' ? 'Registered candidates' : 'Currently accepting applications'} icon={Users} />
        <MetricCard label="Total applicants" value={applications.length} hint="Across your opportunities" icon={FileText} tone="peach" />
        <MetricCard label="Open opportunities" value={user.role === 'admin' ? stats?.opportunities ?? opportunities.length : activeJobs.length} hint="Published roles" icon={BriefcaseBusiness} tone="mint" />
        <MetricCard label={user.role === 'admin' ? 'Placement rate' : 'Awaiting review'} value={user.role === 'admin' ? `${stats?.placementRate ?? 0}%` : pending.length} hint={user.role === 'admin' ? 'Selected students' : 'New applications'} icon={Sparkles} tone="blue" />
      </div>
      <div className="dashboard-grid recruiter-grid">
        <section className="content-card">
          <div className="section-heading"><div><div className="eyebrow">YOUR OPENINGS</div><h2>Recent opportunities</h2></div><button className="text-button" onClick={() => onPageChange('manage')}>Manage all <ArrowRight size={15} /></button></div>
          {opportunities.length ? <div className="recommend-list">{opportunities.slice(0, 4).map((job) => <div className="team-job-row" key={job._id}><div className="company-logo">{job.companyName?.slice(0, 1)}</div><div className="team-job-info"><strong>{job.title}</strong><span>{job.companyName} · {job.type}</span></div><span className={`status-pill ${job.status === 'open' ? 'status-open' : 'status-closed'}`}>{job.status}</span></div>)}</div> : <EmptyState title="Your first role is waiting" detail="Publish an opportunity and start meeting qualified candidates." action={onPost} actionLabel="Post a role" />}
        </section>
        <section className="content-card">
          <div className="section-heading"><div><div className="eyebrow">INCOMING</div><h2>New applicants</h2></div><button className="text-button" onClick={() => onPageChange('applications')}>Review all <ArrowRight size={15} /></button></div>
          {pending.length ? <div className="pipeline-list">{pending.map((application) => <div className="applicant-row" key={application._id}><div className="avatar">{application.student?.fullName?.slice(0, 1)}</div><div className="applicant-details"><strong>{application.student?.fullName}</strong><span>{application.opportunity?.title}</span></div><button className="small-action" onClick={() => onStatusChange(application._id, 'shortlisted')}>Shortlist</button></div>)}</div> : <EmptyState title="All caught up" detail="New applications will appear here." />}
        </section>
      </div>
    </>
  );
}

function OpportunityPage({ opportunities, applications, user, search, onSearch, typeFilter, onTypeFilter, filters, onFilterChange, onApply, onPost }) {
  const appliedIds = new Set(applications.map((application) => application.opportunity?._id));
  return (
    <div className="page-section">
      <div className="page-title-row"><div><div className="eyebrow">FIND YOUR NEXT STEP</div><h1>Explore opportunities</h1><p>Thoughtful matches for the work you want to do.</p></div>{user.role !== 'student' && <button className="button button-primary" onClick={onPost}><Plus size={17} /> Post a role</button>}</div>
      <div className="filter-bar">
        <label className="filter-search"><Search size={17} /><input placeholder="Role, company, or location" value={search} onChange={(event) => onSearch(event.target.value)} /></label>
        <label className="filter-select"><Filter size={16} /><select value={typeFilter} onChange={(event) => onTypeFilter(event.target.value)}><option>All types</option><option>Internship</option><option>Full-time</option></select><ChevronDown size={14} /></label>
        <span className="results-count">{opportunities.length} opportunities</span>
      </div>
      <div className="advanced-filters">
        <label><Building2 size={14} /><input placeholder="Company" value={filters.company} onChange={(event) => onFilterChange('company', event.target.value)} /></label>
        <label><MapPin size={14} /><input placeholder="Location" value={filters.location} onChange={(event) => onFilterChange('location', event.target.value)} /></label>
        <label><Sparkles size={14} /><input placeholder="Skills (comma-separated)" value={filters.skills} onChange={(event) => onFilterChange('skills', event.target.value)} /></label>
        <label><span className="currency-prefix">₹</span><input type="number" min="0" placeholder="Minimum pay" value={filters.minSalary} onChange={(event) => onFilterChange('minSalary', event.target.value)} /></label>
      </div>
      <div className="opportunity-grid">
        {opportunities.map((job) => <OpportunityCard key={job._id} job={job} user={user} applied={appliedIds.has(job._id)} onApply={onApply} />)}
      </div>
      {!opportunities.length && <div className="content-card"><EmptyState title="No opportunities found" detail="Try changing your search or check back soon." /></div>}
    </div>
  );
}

function OpportunityCard({ job, user, applied, onApply }) {
  const eligible = job.eligibilityResult?.eligible;
  return (
    <article className="opportunity-card">
      <div className="opportunity-card-top"><div className="company-logo company-logo-large">{job.companyName?.slice(0, 1)}</div><span className="type-pill">{job.type}</span></div>
      <h3>{job.title}</h3><div className="company-name">{job.companyName}</div>
      <div className="opportunity-meta"><span><MapPin size={14} />{job.location}</span><span><BriefcaseBusiness size={14} />{job.workMode}</span></div>
      <p className="opportunity-description">{job.description}</p>
      <div className="tag-row">{(job.eligibility?.skills || []).slice(0, 3).map((skill) => <span className="skill-tag" key={skill}>{skill}</span>)}{(job.eligibility?.skills || []).length > 3 && <span className="skill-tag">+{job.eligibility.skills.length - 3}</span>}</div>
      <div className="opportunity-card-footer"><div><strong>{job.salary || (job.salaryMin ? `₹${Number(job.salaryMin).toLocaleString()}+ / month` : 'Compensation varies')}</strong><span>Apply by {dateLabel(job.deadline)}</span></div>
        {user.role === 'student' ? <button className={`button ${applied ? 'button-muted' : 'button-primary'}`} disabled={applied || !eligible} title={!eligible ? job.eligibilityResult?.reasons?.join(' ') : ''} onClick={() => onApply(job._id)}>{applied ? 'Applied' : eligible ? 'Apply now' : 'Not eligible'}{!applied && eligible && <ArrowRight size={15} />}</button> : <span className="status-pill status-open">{job.status}</span>}
      </div>
      {user.role === 'student' && job.eligibilityResult && <div className={`eligibility-note ${eligible ? 'eligible' : ''}`}>{eligible ? <><Check size={13} /> Profile and resume match {job.eligibilityResult.matchPercent}% of required skills</> : <><CircleHelp size={13} /> {job.eligibilityResult.reasons[0]}</>}</div>}
    </article>
  );
}

function OpportunityRow({ job, onApply }) {
  return <div className="opportunity-row"><div className="company-logo">{job.companyName?.slice(0, 1)}</div><div className="opportunity-row-info"><strong>{job.title}</strong><span>{job.companyName} · {job.location}</span></div><div className="opportunity-row-type">{job.type}</div><button className="round-arrow" aria-label={`Apply for ${job.title}`} onClick={() => onApply(job._id)}><ArrowRight size={16} /></button></div>;
}

function ApplicationRow({ application }) {
  const job = application.opportunity;
  return <div className="application-row"><div className="company-logo company-logo-soft">{job?.companyName?.slice(0, 1) || 'O'}</div><div className="application-info"><strong>{job?.title || 'Opportunity'}</strong><span>{job?.companyName || 'Company'} · {dateLabel(application.createdAt)}</span>{application.interview?.scheduledAt && <span className="interview-summary"><CalendarClock size={12} /> Interview: {new Date(application.interview.scheduledAt).toLocaleString()} · {application.interview.mode} · {application.interview.location}{application.interview.notes ? ` · ${application.interview.notes}` : ''}</span>}</div><span className={`status-pill status-${application.status}`}>{statusLabels[application.status]}</span></div>;
}

function StudentApplications({ applications }) {
  return <div className="page-section"><div className="page-title-row"><div><div className="eyebrow">KEEP EVERY STEP IN VIEW</div><h1>Your applications</h1><p>Stay close to every opportunity you’ve pursued.</p></div></div><div className="content-card applications-table-card">{applications.length ? <div className="applications-table">{applications.map((application) => <ApplicationRow key={application._id} application={application} />)}</div> : <EmptyState title="No applications yet" detail="Find an opportunity that fits and apply when you’re ready." />}</div></div>;
}

function ManagedApplications({ applications, onStatusChange, onViewResume, onSchedule }) {
  return <div className="page-section"><div className="page-title-row"><div><div className="eyebrow">CANDIDATE PIPELINE</div><h1>Applicant review</h1><p>Review candidates and keep each hiring decision moving.</p></div></div><div className="content-card managed-card">{applications.length ? <div className="managed-table"><div className="table-header"><span>CANDIDATE</span><span>OPPORTUNITY</span><span>PROFILE</span><span>STATUS</span><span>UPDATE</span></div>  {applications.map((application) => <div className="managed-row" key={application._id}><div className="managed-candidate"><div className="avatar">{application.student?.fullName?.slice(0, 1)}</div><div><strong>{application.student?.fullName}</strong><span>{application.student?.email}</span><button className="resume-inline" onClick={() => onViewResume(`/applications/${application._id}/resume`)}>View resume <ArrowUpRight size={12} /></button></div></div><span>{application.opportunity?.title}</span><div className="candidate-profile"><span>{application.student?.department || '—'}{application.student?.cgpa != null ? ` · ${application.student.cgpa} CGPA` : ''}</span>{application.student?.skills?.length > 0 && <span className="candidate-skill-line">Skills: {application.student.skills.slice(0, 4).join(', ')}</span>}{application.student?.certifications?.length > 0 && <span className="candidate-skill-line">Certifications: {application.student.certifications.map((cert) => cert.name).slice(0, 2).join(', ')}</span>}</div><span className={`status-pill status-${application.status}`}>{statusLabels[application.status]}</span><div className="managed-actions"><select aria-label={`Update status for ${application.student?.fullName}`} value={application.status} onChange={(event) => onStatusChange(application._id, event.target.value)}><option value="applied">Applied</option><option value="shortlisted">Shortlisted</option><option value="interview">Interview</option><option value="selected">Selected</option><option value="rejected">Not selected</option></select><button className="schedule-button" onClick={() => onSchedule(application)}><CalendarClock size={13} /> Schedule</button></div></div>)}</div> : <EmptyState title="No applicants to review" detail="Once students apply, their profiles will show up here." />}</div></div>;
}

function ProfilePage({ profile, busy, onChange, onSave, onResume, onViewResume }) {
  const certifications = profile.certifications || [];
  function updateCertification(index, field, value) {
    onChange('certifications', certifications.map((certification, currentIndex) => (
      currentIndex === index ? { ...certification, [field]: value } : certification
    )));
  }

  return (
    <div className="page-section profile-page">
      <div className="page-title-row">
        <div><div className="eyebrow">YOUR STORY, YOUR WAY</div><h1>Profile & resume</h1><p>A complete profile helps us find opportunities made for you.</p></div>
      </div>
      <div className="profile-layout">
        <form className="content-card profile-form" onSubmit={onSave}>
          <div className="section-heading"><div><h2>Academic profile</h2><p>Your details help us check eligibility.</p></div></div>
          <label>Full name<input value={profile.fullName || ''} disabled /></label>
          <label>Email address<input value={profile.email || ''} disabled /></label>
          <div className="profile-two-col">
            <label>Department<input value={profile.department || ''} onChange={(event) => onChange('department', event.target.value)} placeholder="e.g. Computer Science" /></label>
            <label>Graduation year<input type="number" min="2000" max="2100" value={profile.graduationYear || ''} onChange={(event) => onChange('graduationYear', event.target.value)} placeholder="2027" /></label>
          </div>
          <label>CGPA (out of 10)<input type="number" min="0" max="10" step="0.01" value={profile.cgpa ?? ''} onChange={(event) => onChange('cgpa', event.target.value)} placeholder="e.g. 8.4" /></label>
          <label>Skills <span className="label-hint">Separate each skill with a comma</span><textarea rows="3" value={Array.isArray(profile.skills) ? profile.skills.join(', ') : profile.skills || ''} onChange={(event) => onChange('skills', event.target.value)} placeholder="React, Node.js, Figma..." /></label>
          <div className="certification-heading"><div><h3>Certifications</h3><span>Add courses and credentials relevant to your career.</span></div><button type="button" className="text-button" onClick={() => onChange('certifications', [...certifications, { name: '', issuer: '', issuedAt: '', credentialUrl: '' }])}><Plus size={14} /> Add certification</button></div>
          {certifications.length === 0 && <div className="certification-empty">No certifications added yet.</div>}
          {certifications.map((certification, index) => (
            <div className="certification-entry" key={`${index}-${certification.name}`}>
              <div className="profile-two-col">
                <label>Certificate name<input value={certification.name || ''} onChange={(event) => updateCertification(index, 'name', event.target.value)} placeholder="e.g. AWS Cloud Practitioner" /></label>
                <label>Issuer<input value={certification.issuer || ''} onChange={(event) => updateCertification(index, 'issuer', event.target.value)} placeholder="e.g. Amazon Web Services" /></label>
              </div>
              <div className="profile-two-col">
                <label>Issue date<input type="date" value={certification.issuedAt ? String(certification.issuedAt).slice(0, 10) : ''} onChange={(event) => updateCertification(index, 'issuedAt', event.target.value)} /></label>
                <label>Credential URL<input type="url" value={certification.credentialUrl || ''} onChange={(event) => updateCertification(index, 'credentialUrl', event.target.value)} placeholder="https://" /></label>
              </div>
              <button type="button" className="remove-certification" onClick={() => onChange('certifications', certifications.filter((_, certIndex) => certIndex !== index))}>Remove certification</button>
            </div>
          ))}
          <div className="profile-form-footer"><span>Changes are visible to recruiters when you apply.</span><button className="button button-primary" disabled={busy}>Save changes <Check size={16} /></button></div>
        </form>
        <div className="content-card resume-card">
          <div className="resume-card-icon"><FileText size={22} /></div><div className="eyebrow">YOUR RESUME</div><h2>Make your first impression count.</h2>
          <p>Upload a PDF resume (up to 5 MB). Text skills are matched against employer requirements.</p>
          {profile.resumeUrl ? <button className="resume-link" onClick={onViewResume}><FileText size={17} /><span>View current resume</span><ArrowUpRight size={15} /></button> : <div className="resume-empty">No resume uploaded yet</div>}
          <label className="button button-outline upload-button"><Plus size={16} /> {profile.resumeUrl ? 'Replace resume' : 'Upload PDF'}<input type="file" accept="application/pdf,.pdf" onChange={onResume} disabled={busy} /></label>
        </div>
      </div>
    </div>
  );
}

function ManageRoles({ opportunities, applications, onPost, onEdit, onDelete, onClose, onOpenOpportunity, onStatusChange, onViewResume, onSchedule }) {
  return (
    <div className="page-section">
      <div className="page-title-row"><div><div className="eyebrow">HIRING, MADE SIMPLE</div><h1>Manage opportunities</h1><p>Keep roles and applicants moving from first look to final decision.</p></div><button className="button button-primary" onClick={onPost}><Plus size={17} /> Post a role</button></div>
      <div className="content-card role-list-card">
        <div className="section-heading"><div><h2>Published roles</h2><p>{opportunities.length} total opportunities</p></div></div>
        {opportunities.length ? <div className="role-list">{opportunities.map((job) => <div className="role-row" key={job._id}><div className="company-logo">{job.companyName?.slice(0, 1)}</div><div className="role-info"><strong>{job.title}</strong><span>{job.companyName} · {job.type} · {job.location}</span></div><span className="role-applicants">{applications.filter((app) => String(app.opportunity?._id) === String(job._id)).length} applicants</span><span className={`status-pill ${job.status === 'open' ? 'status-open' : 'status-closed'}`}>{job.status}</span><div className="role-actions"><button className="text-button" onClick={() => onEdit(job)} aria-label={`Edit ${job.title}`}><Pencil size={14} /> Edit</button>{job.status === 'open' ? <button className="text-button close-role" onClick={() => onClose(job._id)}>Close <X size={14} /></button> : <button className="text-button" onClick={() => onOpenOpportunity(job._id)}><Check size={14} /> Reopen</button>}<button className="delete-role" onClick={() => onDelete(job)} aria-label={`Delete ${job.title}`}><Trash2 size={14} /></button></div></div>)}</div> : <EmptyState title="No published roles" detail="Share an opportunity to start building your candidate pipeline." action={onPost} actionLabel="Create opportunity" />}
      </div>
      <div className="content-card managed-card">
        <div className="section-heading"><div><div className="eyebrow">CANDIDATE PIPELINE</div><h2>Applicants</h2></div><span className="results-count">{applications.length} candidates</span></div>
        {applications.length ? <div className="managed-table">
          <div className="table-header"><span>CANDIDATE</span><span>OPPORTUNITY</span><span>PROFILE</span><span>STATUS</span><span>UPDATE</span></div>
          {applications.slice(0, 8).map((application) => <div className="managed-row" key={application._id}>
            <div className="managed-candidate"><div className="avatar">{application.student?.fullName?.slice(0, 1)}</div><div><strong>{application.student?.fullName}</strong><span>{application.student?.email}</span><button className="resume-inline" onClick={() => onViewResume(`/applications/${application._id}/resume`)}>View resume <ArrowUpRight size={12} /></button></div></div>
            <span>{application.opportunity?.title}</span><div className="candidate-profile"><span>{application.student?.department || '—'}</span>{application.student?.skills?.length > 0 && <span className="candidate-skill-line">Skills: {application.student.skills.slice(0, 4).join(', ')}</span>}{application.student?.certifications?.length > 0 && <span className="candidate-skill-line">Certifications: {application.student.certifications.map((cert) => cert.name).slice(0, 2).join(', ')}</span>}</div><span className={`status-pill status-${application.status}`}>{statusLabels[application.status]}</span>
            <div className="managed-actions"><select aria-label={`Update status for ${application.student?.fullName}`} value={application.status} onChange={(event) => onStatusChange(application._id, event.target.value)}><option value="applied">Applied</option><option value="shortlisted">Shortlisted</option><option value="interview">Interview</option><option value="selected">Selected</option><option value="rejected">Not selected</option></select><button className="schedule-button" onClick={() => onSchedule(application)}><CalendarClock size={13} /> Schedule</button></div>
          </div>)}
        </div> : <EmptyState title="No applicants yet" detail="Applications will appear here as soon as candidates apply." />}
      </div>
    </div>
  );
}

function AnalyticsPage({ stats }) {
  const cards = [
    ['Registered students', stats?.students ?? '—', Users, 'violet'],
    ['Eligible students', stats?.eligibleStudents ?? '—', Check, 'mint'],
    ['Recruiting companies', stats?.companies ?? '—', Building2, 'peach'],
    ['Open opportunities', stats?.opportunities ?? '—', BriefcaseBusiness, 'blue'],
    ['Applications', stats?.applications ?? '—', FileText, 'violet'],
    ['Selected students', stats?.selected ?? '—', Award, 'mint'],
  ];
  return <div className="page-section"><div className="page-title-row"><div><div className="eyebrow">CAMPUS AT A GLANCE</div><h1>Placement analytics</h1><p>Understand activity and outcomes across your campus.</p></div><span className="period-chip">All time <ChevronDown size={14} /></span></div><div className="metrics-grid analytics-metrics">{cards.map(([label, value, Icon, tone], index) => <MetricCard key={label} label={label} value={value} hint={index === 4 ? 'Submitted to date' : 'Across the platform'} icon={Icon} tone={tone} />)}</div><div className="analytics-layout"><section className="content-card placement-card"><div className="section-heading"><div><div className="eyebrow">OUTCOMES</div><h2>Placement success</h2></div><span className="metric-trend"><ArrowUpRight size={14} /> Selected candidates</span></div><div className="placement-chart"><div className="chart-ring" style={{ '--percent': `${Math.min(stats?.placementRate || 0, 100)}%` }}><div><strong>{stats?.placementRate ?? 0}%</strong><span>placement rate</span></div></div><div className="chart-legend"><div><span className="legend-dot green" /><span>Selected students</span><strong>{stats?.selected ?? 0}</strong></div><div><span className="legend-dot gray" /><span>Registered students</span><strong>{stats?.students ?? 0}</strong></div></div></div></section><section className="content-card analytics-note"><div className="note-icon note-violet"><Sparkles size={17} /></div><div className="eyebrow">A NOTE ON YOUR DATA</div><h2>Better visibility.<br />Better decisions.</h2><p>These numbers update as students apply and recruiters share outcomes. Eligible counts use current open roles and student profiles.</p><div className="data-quality"><span className="live-dot" /> Live platform totals</div></section></div></div>;
}

function NotificationPanel({ notifications, unreadCount, onRead, onReadAll }) {
  return <div className="notification-panel">
    <div className="notification-panel-heading"><div><strong>Notifications</strong><span>{unreadCount ? `${unreadCount} unread` : 'You’re all caught up'}</span></div>{unreadCount > 0 && <button className="text-button" onClick={onReadAll}>Mark all read</button>}</div>
    {notifications.length ? notifications.map((notification) => <button className={`notification-item ${notification.readAt ? '' : 'unread'}`} key={notification._id} onClick={() => onRead(notification)}>
      <span className="notification-item-icon"><Bell size={15} /></span><span className="notification-item-copy"><strong>{notification.title}</strong><span>{notification.message}</span><small>{new Date(notification.createdAt).toLocaleString()}</small>{notification.emailStatus === 'failed' && <small className="email-warning">Email delivery failed; in-app alert is available.</small>}</span>{!notification.readAt && <i />}
    </button>) : <EmptyState title="Nothing new" detail="Application and interview updates will show here." />}
  </div>;
}

function NotificationsPage({ notifications, unreadCount, onRead, onReadAll }) {
  return (
    <div className="page-section">
      <div className="page-title-row">
        <div><div className="eyebrow">YOUR UPDATES</div><h1>Notifications</h1><p>Keep up with new opportunities, applications, and interviews.</p></div>
        {unreadCount > 0 && <button className="button button-outline" onClick={onReadAll}>Mark all as read</button>}
      </div>
      <section className="content-card notifications-page-card">
        {notifications.length ? (
          <div className="notifications-page-list">
            {notifications.map((notification) => (
              <button
                type="button"
                className={`notifications-page-item ${notification.readAt ? '' : 'unread'}`}
                key={notification._id}
                onClick={() => onRead(notification)}
              >
                <span className="notifications-page-icon"><Bell size={17} /></span>
                <span className="notifications-page-copy">
                  <strong>{notification.title}</strong>
                  <span>{notification.message}</span>
                  <small>{new Date(notification.createdAt).toLocaleString()}</small>
                  {notification.emailStatus === 'failed' && <small className="email-warning">Email delivery failed; in-app alert is available.</small>}
                </span>
                {!notification.readAt && <span className="notifications-page-unread">New</span>}
                <ArrowRight className="notifications-page-arrow" size={16} />
              </button>
            ))}
          </div>
        ) : <EmptyState title="You’re all caught up" detail="New opportunity, application, and interview updates will appear here." />}
      </section>
    </div>
  );
}

function InterviewModal({ application, form, busy, onChange, onClose, onSubmit }) {
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="interview-title">
    <div className="modal-heading"><div><div className="eyebrow">MOVE THE CONVERSATION FORWARD</div><h2 id="interview-title">Schedule an interview</h2><p>{application?.student?.fullName} · {application?.opportunity?.title}</p></div><button className="icon-button" aria-label="Close" onClick={onClose}><X size={19} /></button></div>
    <form className="post-form" onSubmit={onSubmit}>
      <label>Date and time<input type="datetime-local" required value={form.scheduledAt} onChange={(event) => onChange('scheduledAt', event.target.value)} /></label>
      <div className="profile-two-col"><label>Interview format<select value={form.mode} onChange={(event) => onChange('mode', event.target.value)}><option>Online</option><option>On-site</option></select></label><label>{form.mode === 'Online' ? 'Meeting link' : 'Address / room'}<input required value={form.location} onChange={(event) => onChange('location', event.target.value)} placeholder={form.mode === 'Online' ? 'https://meet.example.com/...' : 'Building and room'} /></label></div>
      <label>Notes for the candidate<textarea rows="3" maxLength="2000" value={form.notes} onChange={(event) => onChange('notes', event.target.value)} placeholder="What should they prepare?" /></label>
      <div className="modal-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={busy}><CalendarClock size={15} /> Schedule interview</button></div>
    </form>
  </section></div>;
}

function PostOpportunityModal({ form, editing, busy, onChange, onClose, onSubmit }) {
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="post-title"><div className="modal-heading"><div><div className="eyebrow">{editing ? 'KEEP THE ROLE DETAILS CURRENT' : 'FIND YOUR NEXT GREAT HIRE'}</div><h2 id="post-title">{editing ? 'Edit opportunity' : 'Post an opportunity'}</h2><p>Give candidates a clear picture of the role.</p></div><button className="icon-button" aria-label="Close" onClick={onClose}><X size={19} /></button></div><form className="post-form" onSubmit={onSubmit}><label>Role title<input required maxLength="120" value={form.title} onChange={(event) => onChange('title', event.target.value)} placeholder="e.g. Product Design Intern" /></label><div className="profile-two-col"><label>Opportunity type<select value={form.type} onChange={(event) => onChange('type', event.target.value)}><option>Internship</option><option>Full-time</option></select></label><label>Work mode<select value={form.workMode} onChange={(event) => onChange('workMode', event.target.value)}><option>On-site</option><option>Hybrid</option><option>Remote</option></select></label></div><div className="profile-two-col"><label>Location<input required value={form.location} onChange={(event) => onChange('location', event.target.value)} placeholder="e.g. Bengaluru" /></label><label>Salary / stipend<input value={form.salary} onChange={(event) => onChange('salary', event.target.value)} placeholder="e.g. ₹35,000 / month" /></label></div><label>Minimum salary / stipend (₹ per month)<input type="number" min="0" step="500" value={form.salaryMin} onChange={(event) => onChange('salaryMin', event.target.value)} placeholder="e.g. 25000" /></label><label>Description<textarea required rows="4" maxLength="5000" value={form.description} onChange={(event) => onChange('description', event.target.value)} placeholder="What will the candidate work on?" /></label><div className="profile-two-col"><label>Departments <span className="label-hint">Comma-separated; leave blank for any</span><input value={form.departments} onChange={(event) => onChange('departments', event.target.value)} placeholder="Computer Science, IT" /></label><label>Required skills <span className="label-hint">Comma-separated</span><input value={form.skills} onChange={(event) => onChange('skills', event.target.value)} placeholder="React, Figma" /></label></div><div className="profile-two-col"><label>Minimum CGPA<input type="number" min="0" max="10" step="0.1" value={form.minimumCgpa} onChange={(event) => onChange('minimumCgpa', event.target.value)} /></label><label>Graduation year <span className="label-hint">Leave blank for any year</span><input type="number" min="2000" max="2100" value={form.graduationYear} onChange={(event) => onChange('graduationYear', event.target.value)} placeholder="2027" /></label></div><label>Application deadline<input type="date" required value={form.deadline} onChange={(event) => onChange('deadline', event.target.value)} /></label><div className="modal-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={busy}>{editing ? 'Save changes' : 'Publish opportunity'} <ArrowRight size={16} /></button></div></form></section></div>;
}

function EmptyState({ title, detail, action, actionLabel }) {
  return <div className="empty-state"><div className="empty-symbol"><Sparkles size={19} /></div><strong>{title}</strong><span>{detail}</span>{action && <button className="text-button" onClick={action}>{actionLabel} <ArrowRight size={14} /></button>}</div>;
}

export default App;
