import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, getDocs, getDoc, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { Crown, Search, Trash2, ShieldAlert, Users, X, Loader } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import './SuperAdminPortal.css';

function SuperAdminPortal() {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(null);
  const [usersList, setUsersList] = useState([]);
  const [loading, setLoading] = useState(true);

  // UI State
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const [selectedUserId, setSelectedUserId] = useState(null);

  useEffect(() => {
    const verifySuperAdmin = async () => {
      const saved = localStorage.getItem("forensync_user");
      if (!saved) {
        navigate('/login');
        return;
      }
      
      try {
        const cachedUser = JSON.parse(saved);
        if (!cachedUser.uid) throw new Error("Invalid cache");
        
        const docRef = doc(db, 'users', cachedUser.uid);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          const freshUser = docSnap.data();
          setCurrentUser(freshUser);
          
          if (freshUser.role === 'SuperAdmin') {
            fetchUsers();
          } else {
            setLoading(false);
          }
        } else {
          setLoading(false);
        }
      } catch (err) {
        console.error("Super Admin check failed:", err);
        setLoading(false);
      }
    };
    
    verifySuperAdmin();
  }, [navigate]);

  const fetchUsers = async () => {
    try {
      const usersRef = collection(db, 'users');
      const snapshot = await getDocs(usersRef);
      const usersData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setUsersList(usersData);
    } catch (error) {
      console.error("Failed to fetch users:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateUser = async (userId, field, value) => {
    try {
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, {
        [field]: value
      });
      setUsersList(prev => prev.map(u => u.id === userId ? { ...u, [field]: value } : u));
    } catch (error) {
      console.error(`Failed to update ${field}:`, error);
      alert(`Error updating ${field}`);
    }
  };

  const handleDeleteUser = async (userId, userName, e) => {
    if (e) e.stopPropagation();
    if (!window.confirm(`Are you absolutely sure you want to permanently delete user "${userName}"? This cannot be undone.`)) {
      return;
    }
    
    try {
      await deleteDoc(doc(db, 'users', userId));
      setUsersList(prev => prev.filter(u => u.id !== userId));
      if (selectedUserId === userId) setSelectedUserId(null);
    } catch (error) {
      console.error("Failed to delete user:", error);
      alert("Error deleting user.");
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '80vh', textAlign: 'center' }}>
        <Loader size={40} color="var(--accent-blue)" style={{ animation: 'adminSpin 1s linear infinite' }} />
        <p style={{ marginTop: '15px', color: 'var(--text-secondary)', fontWeight: 'bold' }}>Verifying SuperAdmin Credentials...</p>
      </div>
    );
  }

  if (!currentUser || currentUser.role !== 'SuperAdmin') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '80vh', textAlign: 'center' }}>
        <h2 style={{ fontSize: '2.5rem', color: '#b91c1c', margin: '0 0 10px 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
          <ShieldAlert size={40} /> Access Denied
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', maxWidth: '400px', marginBottom: '25px', lineHeight: '1.5' }}>
          This sector is highly restricted. Only authorized Super Administrators possess the cryptographic clearance to access this portal.
        </p>
        <button 
          onClick={() => navigate('/dashboard')} 
          style={{ padding: '12px 24px', background: 'var(--bg-hover)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', borderRadius: '8px', cursor: 'pointer', fontSize: '1rem', fontWeight: 'bold' }}
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  // Derived Stats
  const adminsCount = usersList.filter(u => u.role === 'Admin' || u.role === 'SuperAdmin').length;
  const pendingAdmins = usersList.filter(u => u.role === 'Admin' && (!u.isVerifiedAdmin || !u.isVerifiedID)).length;

  // Filter & Search Logic
  const filteredUsers = usersList.filter(user => {
    const matchesSearch = (user.name || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (user.email || '').toLowerCase().includes(searchQuery.toLowerCase());
    
    if (!matchesSearch) return false;

    if (activeFilter === 'Students') return user.role === 'Student';
    if (activeFilter === 'Admins') return user.role === 'Admin' || user.role === 'SuperAdmin';
    if (activeFilter === 'Pending') return user.role === 'Admin' && (!user.isVerifiedAdmin || !user.isVerifiedID);
    return true; // 'All'
  });

  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  const getRoleColor = (role) => {
    if (role === 'SuperAdmin') return { bg: 'rgba(245, 158, 11, 0.1)', color: '#d97706' };
    if (role === 'Admin') return { bg: 'rgba(59, 130, 246, 0.1)', color: '#2563eb' };
    return { bg: 'rgba(16, 185, 129, 0.1)', color: '#059669' };
  };

  const selectedUser = usersList.find(u => u.id === selectedUserId);

  return (
    <div className="super-admin-container">
      
      {/* Header */}
      <div className="super-admin-header-row">
        <div className="super-admin-header-title">
          <h1>
            <Crown size={32} color="#f59e0b" />
            SuperAdmin Control
          </h1>
          <p>Manage system access, identities, and global permissions.</p>
        </div>
        <div className="header-stats">
          <div className="stat-chip">
            <Users size={18} color="#94a3b8" />
            <span className="stat-label">Total Users</span>
            <span className="stat-value">{usersList.length}</span>
          </div>
        </div>
      </div>

      {/* Controls: Search & Filters */}
      <div className="controls-row">
        <div className="search-wrapper">
          <Search size={18} className="search-icon" />
          <input 
            type="text" 
            placeholder="Search by name or email ID..." 
            className="admin-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="admin-tabs">
          {['All', 'Students', 'Admins', 'Pending'].map(filter => {
            let countLabel = null;
            if (filter === 'Admins') {
              countLabel = <span className="filter-badge">{adminsCount}</span>;
            } else if (filter === 'Pending' && pendingAdmins > 0) {
              countLabel = <span className="filter-badge yellow">{pendingAdmins}</span>;
            }
            
            return (
              <button 
                key={filter}
                className={`admin-tab ${activeFilter === filter ? 'active' : ''}`}
                onClick={() => setActiveFilter(filter)}
              >
                {filter} {countLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Users Table */}
      <div className="users-table-container">
        <div className="table-header">
          <div>User Identity</div>
          <div>Secure Comm (Email)</div>
          <div>Clearance Level</div>
          <div>Verification Status</div>
          <div style={{ textAlign: 'right' }}>Action</div>
        </div>

        {filteredUsers.map(user => {
          const isSelected = selectedUserId === user.id;
          const roleColors = getRoleColor(user.role || 'Student');
          const isFullyVerified = user.role === 'Admin' && user.isVerifiedAdmin && user.isVerifiedID;
          const isStudent = user.role !== 'Admin' && user.role !== 'SuperAdmin';

          return (
            <div 
              key={user.id} 
              className={`user-row-wrapper ${isSelected ? 'selected' : ''}`}
            >
              <div className="user-row" onClick={() => setSelectedUserId(user.id)}>
                <div className="cell-user">
                  <div className="avatar" style={{ background: roleColors.bg, color: roleColors.color }}>
                    {getInitials(user.name)}
                  </div>
                  <span className="user-name">{user.name || 'Anonymous Protocol'}</span>
                </div>
                
                <div className="cell-email">{user.email}</div>
                
                <div className="cell-role">
                  <span className="role-badge" style={{ background: roleColors.bg, color: roleColors.color }}>
                    {user.role || 'Student'}
                  </span>
                </div>
                
                <div className="cell-verified">
                  {isStudent ? (
                    <><div className="sa-status-dot active"></div> Auto (Student)</>
                  ) : isFullyVerified || user.role === 'SuperAdmin' ? (
                    <><div className="sa-status-dot active"></div> Verified</>
                  ) : (
                    <><div className="sa-status-dot pending"></div> Action Required</>
                  )}
                </div>

                <div className="cell-actions">
                  <button className="btn-icon" title="Permanently Delete User" onClick={(e) => handleDeleteUser(user.id, user.name, e)}>
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
        
        {filteredUsers.length === 0 && (
          <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)', background: 'var(--bg-card)', borderRadius: '12px', border: '1px dashed var(--border-color)' }}>
            No users found matching current parameters.
          </div>
        )}
      </div>

      {/* Side Drawer Overlay and Content */}
      <AnimatePresence>
        {selectedUserId && selectedUser && (
          <div className="side-drawer-overlay" onClick={() => setSelectedUserId(null)}>
            <motion.div 
              className="side-drawer"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              onClick={(e) => e.stopPropagation()} // Prevent closing when clicking inside drawer
            >
              <div className="drawer-header">
                <h3>Edit User Profile</h3>
                <button className="btn-close" onClick={() => setSelectedUserId(null)}>
                  <X size={20} />
                </button>
              </div>
              
              <div className="drawer-content">
                
                {/* Section 1: Access Settings */}
                <div className="drawer-section">
                  <h4 className="drawer-section-title">System Access</h4>
                  
                  <div className="form-group">
                    <label>Security Clearance Role</label>
                    <select 
                      className="custom-select input-role"
                      value={selectedUser.role || 'Student'}
                      onChange={(e) => handleUpdateUser(selectedUser.id, 'role', e.target.value)}
                    >
                      <option value="Student">Student (Standard Access)</option>
                      <option value="Admin">Admin (Upload Capabilities)</option>
                      <option value="SuperAdmin">SuperAdmin (Master Control)</option>
                    </select>
                  </div>

                  {selectedUser.role === 'Admin' && (
                    <div className="form-group">
                      <label>Administrative Designation</label>
                      <select 
                        className="custom-select input-role"
                        value={selectedUser.adminType || 'Teacher'}
                        onChange={(e) => handleUpdateUser(selectedUser.id, 'adminType', e.target.value)}
                      >
                        <option value="Teacher">Teacher / Faculty</option>
                        <option value="CR">Class Representative</option>
                        <option value="ActiveContributor">Active Contributor</option>
                      </select>
                    </div>
                  )}

                  {(selectedUser.role === 'Admin' || selectedUser.role === 'SuperAdmin') && (
                    <>
                      <div className="toggle-wrapper">
                        <span className="toggle-label">Console Access Authorized</span>
                        <label className="mission-switch">
                          <input 
                            type="checkbox" 
                            checked={selectedUser.isVerifiedAdmin || false}
                            onChange={(e) => handleUpdateUser(selectedUser.id, 'isVerifiedAdmin', e.target.checked)}
                          />
                          <span className="mission-slider"></span>
                        </label>
                      </div>
                      
                      <div className="toggle-wrapper">
                        <span className="toggle-label">Identity Cryptographically Verified</span>
                        <label className="mission-switch">
                          <input 
                            type="checkbox" 
                            checked={selectedUser.isVerifiedID || false}
                            onChange={(e) => handleUpdateUser(selectedUser.id, 'isVerifiedID', e.target.checked)}
                          />
                          <span className="mission-slider"></span>
                        </label>
                      </div>
                    </>
                  )}
                </div>

                {/* Section 2: Account Info */}
                <div className="drawer-section">
                  <h4 className="drawer-section-title">Node Diagnostics</h4>
                  
                  <div className="form-group">
                    <label>User Identity (Name)</label>
                    <input 
                      type="text" 
                      className="custom-input input-identity"
                      value={selectedUser.name || ''}
                      onChange={(e) => handleUpdateUser(selectedUser.id, 'name', e.target.value)}
                    />
                  </div>
                  
                  <div className="form-group">
                    <label>Secure Comm (Email)</label>
                    <input 
                      type="email" 
                      className="custom-input input-comm"
                      value={selectedUser.email || ''}
                      onChange={(e) => handleUpdateUser(selectedUser.id, 'email', e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label>Enrollment / Roll Number</label>
                    <input 
                      type="text" 
                      className="custom-input input-academic"
                      placeholder="e.g. 250348004012"
                      value={selectedUser.enrollmentNumber || selectedUser.rollNumber || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        handleUpdateUser(selectedUser.id, 'enrollmentNumber', val);
                        handleUpdateUser(selectedUser.id, 'rollNumber', val);
                      }}
                    />
                  </div>

                  <div className="form-group">
                    <label>Program ID</label>
                    <input 
                      type="text" 
                      className="custom-input input-academic"
                      placeholder="e.g. btech-mtech-cybersecurity"
                      value={selectedUser.programId || ''}
                      onChange={(e) => handleUpdateUser(selectedUser.id, 'programId', e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label>Semester ID</label>
                    <input 
                      type="text" 
                      className="custom-input input-academic"
                      placeholder="e.g. sem-3"
                      value={selectedUser.semesterId || ''}
                      onChange={(e) => handleUpdateUser(selectedUser.id, 'semesterId', e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label>Academic Batch</label>
                    <input 
                      type="text" 
                      className="custom-input input-academic"
                      placeholder="e.g. 2025-2030"
                      value={selectedUser.batch || ''}
                      onChange={(e) => handleUpdateUser(selectedUser.id, 'batch', e.target.value)}
                    />
                  </div>

                  <div className="info-row">
                    <span className="info-label">Unique UID</span>
                    <span className="info-value">{selectedUser.id}</span>
                  </div>

                  <button 
                    className="btn-danger" 
                    onClick={(e) => handleDeleteUser(selectedUser.id, selectedUser.name, e)}
                  >
                    <Trash2 size={18} /> Terminate Node (Remove Account)
                  </button>
                </div>

              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}

export default SuperAdminPortal;
