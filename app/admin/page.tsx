'use client';

import { useState, useEffect } from 'react';
import { Users, TrendingUp, Award, Plus, Edit, Trash2, ToggleLeft, ToggleRight, Save } from 'lucide-react';

interface JobRole {
  id: string;
  name: string;
  description: string;
  keySkills: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface PlatformMetrics {
  totalStudents: number;
  totalSessions: number;
  averageScore: number;
  mostPracticedRoles: { role: string; count: number }[];
}

export default function AdminPanel() {
  const [metrics, setMetrics] = useState<PlatformMetrics>({
    totalStudents: 0,
    totalSessions: 0,
    averageScore: 0,
    mostPracticedRoles: []
  });
  
  const [jobRoles, setJobRoles] = useState<JobRole[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddRole, setShowAddRole] = useState(false);
  const [editingRole, setEditingRole] = useState<JobRole | null>(null);
  const [newRole, setNewRole] = useState({
    name: '',
    description: '',
    keySkills: '',
    isActive: true
  });

  useEffect(() => {
    loadAdminData();
  }, []);

  const loadAdminData = async () => {
    setIsLoading(true);
    try {
      // Load metrics
      const metricsResponse = await fetch('/api/admin/metrics');
      const metricsResult = await metricsResponse.json();
      if (metricsResult.success) {
        setMetrics(metricsResult.metrics);
      }

      // Load job roles
      const rolesResponse = await fetch('/api/admin/job-roles?activeOnly=false');
      const rolesResult = await rolesResponse.json();
      if (rolesResult.success) {
        setJobRoles(rolesResult.roles);
      }
    } catch (error) {
      console.error('Failed to load admin data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddRole = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const roleData = {
      name: newRole.name,
      description: newRole.description,
      keySkills: newRole.keySkills.split(',').map(skill => skill.trim()).filter(Boolean)
    };

    try {
      const response = await fetch('/api/admin/job-roles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(roleData)
      });

      const result = await response.json();
      
      if (result.success) {
        setJobRoles([...jobRoles, result.role]);
        setNewRole({ name: '', description: '', keySkills: '', isActive: true });
        setShowAddRole(false);
        alert('Job role added successfully!');
      } else {
        alert('Failed to add role: ' + (result.error || 'Unknown error'));
      }
    } catch (error) {
      console.error('Add role error:', error);
      alert('Failed to add job role.');
    }
  };

  const handleUpdateRole = async (roleId: string, updates: Partial<JobRole>) => {
    try {
      const response = await fetch('/api/admin/job-roles', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roleId, ...updates })
      });

      const result = await response.json();
      
      if (result.success) {
        setJobRoles(jobRoles.map(role => 
          role.id === roleId ? { ...role, ...updates } : role
        ));
        setEditingRole(null);
      } else {
        alert('Failed to update role: ' + (result.error || 'Unknown error'));
      }
    } catch (error) {
      console.error('Update role error:', error);
      alert('Failed to update job role.');
    }
  };

  const handleDeleteRole = async (roleId: string) => {
    if (!confirm('Are you sure you want to delete this job role?')) return;

    try {
      const response = await fetch(`/api/admin/job-roles?roleId=${roleId}`, {
        method: 'DELETE'
      });

      const result = await response.json();
      
      if (result.success) {
        setJobRoles(jobRoles.filter(role => role.id !== roleId));
      } else {
        alert('Failed to delete role: ' + (result.error || 'Unknown error'));
      }
    } catch (error) {
      console.error('Delete role error:', error);
      alert('Failed to delete job role.');
    }
  };

  const toggleRoleActive = (roleId: string, currentStatus: boolean) => {
    handleUpdateRole(roleId, { isActive: !currentStatus });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-PK', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto text-center py-12">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-primary mb-4"></div>
        <p>Loading admin panel...</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold mb-8">Admin Panel</h1>

      {/* Platform Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-secondary/50 rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total Students</p>
              <p className="text-3xl font-bold">{metrics.totalStudents}</p>
            </div>
            <Users className="text-primary" size={32} />
          </div>
        </div>
        
        <div className="bg-secondary/50 rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total Sessions</p>
              <p className="text-3xl font-bold">{metrics.totalSessions}</p>
            </div>
            <TrendingUp className="text-blue-500" size={32} />
          </div>
        </div>
        
        <div className="bg-secondary/50 rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Average Score</p>
              <p className="text-3xl font-bold">{metrics.averageScore}%</p>
            </div>
            <Award className="text-green-500" size={32} />
          </div>
        </div>
        
        <div className="bg-secondary/50 rounded-xl p-6">
          <div>
            <p className="text-sm text-muted-foreground mb-2">Most Practiced Role</p>
            {metrics.mostPracticedRoles.length > 0 ? (
              <>
                <p className="text-xl font-bold">{metrics.mostPracticedRoles[0].role}</p>
                <p className="text-sm text-muted-foreground">
                  {metrics.mostPracticedRoles[0].count} sessions
                </p>
              </>
            ) : (
              <p className="text-muted-foreground">No data</p>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Job Roles Management */}
        <div className="lg:col-span-2">
          <div className="bg-secondary/50 rounded-xl p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold">Job Roles Management</h2>
              <button
                onClick={() => setShowAddRole(!showAddRole)}
                className="flex items-center space-x-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
              >
                <Plus size={18} />
                <span>Add New Role</span>
              </button>
            </div>

            {/* Add Role Form */}
            {showAddRole && (
              <div className="bg-secondary rounded-lg p-4 mb-6">
                <h3 className="font-semibold mb-3">Add New Job Role</h3>
                <form onSubmit={handleAddRole} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Role Name</label>
                    <input
                      type="text"
                      required
                      value={newRole.name}
                      onChange={(e) => setNewRole({ ...newRole, name: e.target.value })}
                      className="w-full bg-background border border-border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
                      placeholder="e.g., AI/ML Engineer"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium mb-2">Description</label>
                    <textarea
                      required
                      value={newRole.description}
                      onChange={(e) => setNewRole({ ...newRole, description: e.target.value })}
                      className="w-full bg-background border border-border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary h-24 resize-none"
                      placeholder="Brief description of the role..."
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium mb-2">Key Skills (comma-separated)</label>
                    <textarea
                      required
                      value={newRole.keySkills}
                      onChange={(e) => setNewRole({ ...newRole, keySkills: e.target.value })}
                      className="w-full bg-background border border-border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary h-20 resize-none"
                      placeholder="Python, TensorFlow, SQL, Data Analysis..."
                    />
                  </div>
                  
                  <div className="flex space-x-3">
                    <button
                      type="submit"
                      className="px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
                    >
                      Add Role
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddRole(false)}
                      className="px-6 py-2 bg-secondary hover:bg-secondary/80 rounded-lg"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Roles List */}
            <div className="space-y-4">
              {jobRoles.map((role) => (
                <div key={role.id} className="bg-secondary rounded-lg p-4">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <h3 className="font-semibold">{role.name}</h3>
                        <span className={`px-2 py-0.5 rounded-full text-xs ${
                          role.isActive 
                            ? 'bg-green-500/20 text-green-400' 
                            : 'bg-red-500/20 text-red-400'
                        }`}>
                          {role.isActive ? 'Active' : 'Draft'}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground mb-3">{role.description}</p>
                      
                      <div className="flex flex-wrap gap-2 mb-3">
                        {role.keySkills.map((skill, index) => (
                          <span
                            key={index}
                            className="px-2 py-1 bg-primary/20 text-primary rounded text-xs"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                      
                      <p className="text-xs text-muted-foreground">
                        Created: {formatDate(role.createdAt)} • Updated: {formatDate(role.updatedAt)}
                      </p>
                    </div>
                    
                    <div className="flex space-x-2 ml-4">
                      <button
                        onClick={() => toggleRoleActive(role.id, role.isActive)}
                        className={`p-2 rounded-lg ${
                          role.isActive 
                            ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30' 
                            : 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
                        }`}
                        title={role.isActive ? 'Deactivate' : 'Activate'}
                      >
                        {role.isActive ? <ToggleRight size={18} /> : <ToggleLeft size={18} />}
                      </button>
                      
                      <button
                        onClick={() => setEditingRole(role)}
                        className="p-2 bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 rounded-lg"
                        title="Edit"
                      >
                        <Edit size={18} />
                      </button>
                      
                      <button
                        onClick={() => handleDeleteRole(role.id)}
                        className="p-2 bg-red-500/20 text-red-400 hover:bg-red-500/30 rounded-lg"
                        title="Delete"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Edit Role Panel */}
        <div>
          <div className="bg-secondary/50 rounded-xl p-6 sticky top-8">
            {editingRole ? (
              <>
                <h2 className="text-xl font-semibold mb-6">Edit Job Role</h2>
                <form onSubmit={(e) => {
                  e.preventDefault();
                  handleUpdateRole(editingRole.id, editingRole);
                }} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Role Name</label>
                    <input
                      type="text"
                      required
                      value={editingRole.name}
                      onChange={(e) => setEditingRole({ ...editingRole, name: e.target.value })}
                      className="w-full bg-background border border-border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium mb-2">Description</label>
                    <textarea
                      required
                      value={editingRole.description}
                      onChange={(e) => setEditingRole({ ...editingRole, description: e.target.value })}
                      className="w-full bg-background border border-border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary h-32 resize-none"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium mb-2">Key Skills</label>
                    <textarea
                      required
                      value={editingRole.keySkills.join(', ')}
                      onChange={(e) => setEditingRole({ 
                        ...editingRole, 
                        keySkills: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
                      })}
                      className="w-full bg-background border border-border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary h-24 resize-none"
                    />
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <button
                      type="button"
                      onClick={() => setEditingRole(null)}
                      className="px-4 py-2 bg-secondary hover:bg-secondary/80 rounded-lg flex-1"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 flex-1 flex items-center justify-center space-x-2"
                    >
                      <Save size={18} />
                      <span>Save Changes</span>
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <>
                <h2 className="text-xl font-semibold mb-6">Admin Guide</h2>
                <div className="space-y-4">
                  <div className="bg-secondary rounded-lg p-4">
                    <h3 className="font-semibold mb-2">Platform Management</h3>
                    <ul className="space-y-2 text-sm text-muted-foreground">
                      <li>• Add/remove job roles for students to practice</li>
                      <li>• Toggle roles active/draft as needed</li>
                      <li>• Monitor platform usage metrics</li>
                      <li>• Track popular roles and average scores</li>
                    </ul>
                  </div>
                  
                  <div className="bg-secondary rounded-lg p-4">
                    <h3 className="font-semibold mb-2">Role Guidelines</h3>
                    <ul className="space-y-2 text-sm text-muted-foreground">
                      <li>• Use clear, specific role names</li>
                      <li>• Include relevant key skills (5-8 skills)</li>
                      <li>• Write concise descriptions (2-3 sentences)</li>
                      <li>• Keep roles updated with market trends</li>
                    </ul>
                  </div>
                  
                  <div className="bg-secondary rounded-lg p-4">
                    <h3 className="font-semibold mb-2">Metrics Notes</h3>
                    <ul className="space-y-2 text-sm text-muted-foreground">
                      <li>• Data updates automatically</li>
                      <li>• Average score excludes incomplete sessions</li>
                      <li>• Popular roles based on session count</li>
                      <li>• Metrics refresh on page reload</li>
                    </ul>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}