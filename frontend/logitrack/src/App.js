import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import axios from 'axios';
import { Package, Truck, CheckCircle, Clock, Search } from 'lucide-react';
import Login from './Componenta/Login';
import Register from './Componenta/Register';
import { jwtDecode } from "jwt-decode";


// --- UI HELPER STYLES ---
const miniLabel = { fontSize: '11px', color: '#64748b', fontWeight: 'bold', display: 'block', marginBottom: '5px', marginTop: '10px' };
const modalInput = { width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '10px', boxSizing: 'border-box' };

const getStatusColor = (status) => {
  const s = status?.toLowerCase() || '';
  if (s === 'delivered') return { bg: '#dcfce7', text: '#166534' };
  if (s === 'in_transit') return { bg: '#dbeafe', text: '#1e40af' };
  if (s === 'out_for_delivery') return { bg: '#fef3c7', text: '#92400e' };
  return { bg: '#f3f4f6', text: '#374151' };
};

const StatBox = ({ label, val, Icon, color }) => (
  <div style={{
    backgroundColor: 'white',
    padding: '20px',
    borderRadius: '12px',
    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
    borderTop: `4px solid ${color}`, // ⬅️ This adds the professional "Glow"
    display: 'flex',
    alignItems: 'center',
    gap: '15px'
  }}>
    <div style={{ 
      backgroundColor: `${color}15`, // Adds 15% opacity for a soft background tint
      padding: '10px', 
      borderRadius: '10px' 
    }}>
      <Icon size={24} color={color} />
    </div>
    <div>
      <p style={{ fontSize: '14px', color: '#64748b', margin: 0 }}>{label}</p>
      <h3 style={{ fontSize: '24px', fontWeight: 'bold', margin: 0 }}>{val}</h3>
    </div>
  </div>
);

const getProgressWidth = (status) => {
  switch (status) {
    case 'pending': return '10%';
    case 'in_transit': return '50%';
    case 'delivered': return '100%';
    default: return '0%';
  }
};

const getStatusLabel = (status) => {
  const map = {
    'pending': 'Pending',
    'in_transit': 'In Transit',
    'out_for_delivery': 'In Transit', // Displays as In Transit to match your cards
    'delivered': 'Delivered'
  };
  return map[status] || status;
};

const getStatusStyle = (status) => {
  const base = { padding: '5px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '600' };
  if (status === 'pending') return { ...base, backgroundColor: '#fef3c7', color: '#92400e' };
  if (['in_transit', 'out_for_delivery'].includes(status)) return { ...base, backgroundColor: '#dbeafe', color: '#1e40af' };
  if (status === 'delivered') return { ...base, backgroundColor: '#d1fae5', color: '#065f46' };
  return base;
};

function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [isRegistering, setIsRegistering] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [shipments, setShipments] = useState([]);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedShipment, setSelectedShipment] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [estimatedDelivery, setestimatedDelivery] = useState("");
  const [newItemName, setNewItemName] = useState("");
  const [senderAddress, setSenderAddress] = useState("");
  const [receiverAddress, setReceiverAddress] = useState("");
  const [consumerId, setConsumerId] = useState("");
  const [loading, setLoading] = useState(false);
  // Add a new state at the top of your App component
  const [isSaving, setIsSaving] = useState(false);





  const fetchData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await axios.get('http://127.0.0.1:8000/api/shipment/', {
        headers: { Authorization: `Bearer ${token}` }
      });

      // ✅ FIX: Create a new array copy before reversing
      const freshData = res.data || [];
      setShipments([...freshData].reverse());

    } catch (error) {
      console.error("Fetch Error:", error);
    } finally {
      setLoading(false);
    }
  }, [token]);

  const handleLogout = () => {
    // 1. Clear the storage
    localStorage.removeItem('token');

    // 2. Clear the React state
    setToken(null);
    setCurrentUser(null);
    setShipments([]); // Optional: clear data for security

    // 3. Optional: Alert the user
    alert("You have been logged out.");
  };




  // --- 3. MEMOIZED DATA (The Loop-Killer) ---
  // This calculates filteredResults instantly without calling a 'set' state
  const filteredResults = useMemo(() => {
    console.log("Filtering logic running...");
    return shipments.filter(s => {
      const matchesSearch =
        (s.description || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (s.tracking_number || "").toLowerCase().includes(searchTerm.toLowerCase());

      let matchesStatus = false;
      if (statusFilter === "All") {
        matchesStatus = true;
      } else if (statusFilter === "in_transit") {
        matchesStatus = ['in_transit', 'out_for_delivery'].includes(s.status);
      } else {
        matchesStatus = s.status === statusFilter;
      }
      return matchesSearch && matchesStatus;
    });
  }, [searchTerm, statusFilter, shipments]);



  useEffect(() => {
    console.log("State Update Log:", { isModalOpen, token });
  }, [isModalOpen, token]);





  useEffect(() => {
    // 1. Only run logic if we have a token AND we haven't identified the user yet
    if (token && !currentUser) {
      try {
        const decoded = jwtDecode(token);
        setCurrentUser(decoded);
        console.log("User verified:", decoded.user_id);
      } catch (error) {
        // 2. If decoding fails (expired/corrupt), kick them out!
        console.error("Invalid token - logging out");
        handleLogout();
      }
    }
  }, [token, currentUser, handleLogout]); // Add handleLogout to dependencies



  useEffect(() => {
    if (token) {
      fetchData(); // This "kicks off" the API call
    }
  }, [token]);

  useEffect(() => {
    // This will log once per render cycle properly
    console.log("Dashboard Rendered");
  });

  //This acts as a "Gatekeeper"—if there is no token, it stops the dashboard from loading and shows the Login screen instead.
  if (!token) {
    return isRegistering ? (
      <Register onSwitchToLogin={() => setIsRegistering(false)} />
    ) : (
      <Login
        setToken={setToken}
        onSwitchToRegister={() => setIsRegistering(true)}
      />
    );
  }




  // Logout 



  const resetForm = () => {
    setNewItemName('');
    setSenderAddress('');
    setReceiverAddress('');
    setConsumerId('');
    setestimatedDelivery(''); // Using your lowercase 'e'
  };

  const handleCreateShipment = async () => {
    // 1. Validation: Ensure no fields are empty
    if (!newItemName || !senderAddress || !receiverAddress || !consumerId || !estimatedDelivery) {
      alert("Please fill in all fields.");
      return;
    }
    setIsSaving(true);
    try {
      const response = await axios.post('http://127.0.0.1:8000/api/shipment/', {
        // 1. Text description
        description: newItemName,

        // 2. ForeignKeys: These MUST be numbers (User IDs)
        sender: Number(currentUser.user_id), // Current Admin ID
        receiver: Number(consumerId),        // The ID you typed in the 'Consumer' box

        // 3. Addresses: Mapping your form text to the model's TextFields
        source_address: senderAddress,
        delivery_address: receiverAddress,

        // 4. Date & Status
        estimated_delivery: estimatedDelivery,
        status: 'pending',

        // 5. Default weight (since it's required in your model with a default)
        weight: 0.0
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.status === 201 || response.status === 200) {
        alert("Success! Shipment Created.");
        resetForm();
        // Close modal and refresh list
        setIsModalOpen(false);
        fetchData();
      }
    } catch (err) {
      console.error("Backend Response:", err.response?.data);
      // If it still fails, the alert will now tell you exactly which field Django hates
      const errorMsg = JSON.stringify(err.response?.data);
      alert(`Error: ${errorMsg}`);
    }
    finally {
      setIsSaving(false); // 🔓 Unlock the button whether it succeeds or fails
    }
  };

  console.log({ currentUser })

  const updateStatus = async (trackingNum, newStatus) => {
    // Guard Clause: Block Consumers

    if (Number(currentUser?.user_id) !== 1) {

      alert("Unauthorized: Consumers cannot modify tracking status.");
      return;
    }

    try {
      // 1. Send the update
      await axios.patch(`http://127.0.0.1:8000/api/shipment/${trackingNum}/`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // 2. Refresh the background table
      fetchData();

      // 3. Re-fetch this specific shipment to update the Modal/Detail view
      const res = await axios.get(`http://127.0.0.1:8000/api/shipment/${trackingNum}/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSelectedShipment(res.data);

      alert("Status updated successfully!");
    } catch (error) {
      console.error("Update Error:", error.response?.data);
      alert("Update failed. Ensure you have Admin permissions.");
    }
  };


  //Delete 
  const handleDeleteShipment = async (trackingNum) => {
    // 1. The "Confirm" Pop-up
    const confirmed = window.confirm(`Are you sure you want to delete shipment ${trackingNum}? This action cannot be undone.`);

    if (!confirmed) return; // Exit if user clicks 'Cancel'

    try {
      await axios.delete(`http://127.0.0.1:8000/api/shipment/${trackingNum}/`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      alert("Shipment deleted successfully.");
      setSelectedShipment(null); // Close the details panel
      fetchData(); // Refresh the table
    } catch (err) {
      console.error("Delete Error:", err.response?.data);
      alert("Failed to delete. Make sure your Django view allows DELETE requests.");
    }
  };

  const totalShipments = shipments.length;
  const pendingCount = shipments.filter(s => s.status === 'pending').length;
  const inTransitCount = shipments.filter(s => ['in_transit', 'out_for_delivery'].includes(s.status)).length;
  const deliveredCount = shipments.filter(s => s.status === 'delivered').length;


  return (
    <div style={{ backgroundColor: '#f8fafc', minHeight: '100vh', padding: '40px', fontFamily: 'Arial, sans-serif' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>

        {/* --- SECTION 1: HEADER (Title & Logout) --- */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
          <h1 style={{ margin: 0, fontWeight: 'bold', fontSize: '26px' }}>LogiTrack Pro Dashboard</h1>
          <button
            onClick={handleLogout}
            style={{
              backgroundColor: 'transparent',
              color: '#ef4444',
              padding: '10px 20px',
              borderRadius: '10px',
              border: '1px solid #fee2e2',
              cursor: 'pointer',
              fontWeight: '600',
              fontSize: '14px',
              transition: 'all 0.2s ease',
            }}
            onMouseOver={(e) => (e.currentTarget.style.backgroundColor = '#fef2f2')}
            onMouseOut={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
          >
            Logout
          </button>
        </div>

        {/* --- SECTION 2: STAT CARDS --- */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '30px' }}>
          <StatBox label="Total" val={totalShipments} Icon={Package} color="#3b82f6" />
          <StatBox label="Pending" val={pendingCount} Icon={Clock} color="#f59e0b" />
          <StatBox label="In Transit" val={inTransitCount} Icon={Truck} color="#8b5cf6" />
          <StatBox label="Delivered" val={deliveredCount} Icon={CheckCircle} color="#10b981" />
        </div>

        {/* --- SECTION 3: SEARCH, FILTER & ACTIONS --- */}
        <div style={{
          display: 'flex',
          gap: '12px',            // Slightly tighter gap for a cleaner look
          marginBottom: '25px',
          background: 'white',
          padding: '16px',        // Balanced padding
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          alignItems: 'center',
          boxShadow: '0 1px 2px rgba(0,0,0,0.05)' // Subtle shadow
        }}>
          {/* 1. Search Box - This will grow to fill the space */}
          <div style={{ flex: '1', position: 'relative', display: 'flex', alignItems: 'center' }}>
            <Search size={18} color="#94a3b8" style={{ position: 'absolute', left: '12px' }} />
            <input
              placeholder="Search tracking # or item..."
              style={{
                width: '100%',
                padding: '10px 12px 10px 40px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                outline: 'none',
                fontSize: '14px',
                color: '#1e293b'
              }}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* 2. Status Dropdown - Fixed width so it doesn't stretch weirdly */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              padding: '10px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              background: 'white',
              color: '#475569',
              cursor: 'pointer',
              minWidth: '160px', // Ensures "All Statuses" text fits
              height: '40px',    // Matches the input height exactly
              outline: 'none',
              fontSize: '14px'
            }}
          >
            <option value="All">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="in_transit">In Transit</option>
            <option value="delivered">Delivered</option>
          </select>

          {/* 3. New Shipment Button */}
          {Number(currentUser?.user_id) == 1 && (
            <button
              onClick={() => setIsModalOpen(true)}
              style={{
                backgroundColor: '#2563eb',
                color: 'white',
                padding: '10px 20px',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                fontWeight: '600',
                fontSize: '14px',
                height: '40px', // Matches the other two elements
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                whiteSpace: 'nowrap'
              }}
            >
              <span>+</span> New Shipment
            </button>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: selectedShipment ? '1.6fr 1fr' : '1fr', gap: '20px' }}>
          <div style={{ background: 'white', borderRadius: '16px', overflow: 'hidden', border: '1px solid #e2e8f0' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead style={{ background: '#f8fafc' }}>
                <tr>
                  <th style={{ padding: '15px', textAlign: 'left' }}>Item Description</th>
                  <th style={{ padding: '15px', textAlign: 'left' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredResults.map((s) => (
                  <tr
                    key={s.id}
                    onClick={() => setSelectedShipment(s)}
                    style={{ borderTop: '1px solid #f1f5f9', cursor: 'pointer' }}
                    onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f8fafc'}
                    onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                  >
                    {/* 1. New Column: Tracking Number */}
                    <td style={{ padding: '15px', fontWeight: '500' }}>{s.tracking_number}</td>

                    {/* 2. Description Column */}
                    <td style={{ padding: '15px' }}>{s.description}</td>

                    {/* 3. Status Column with Clean Labels */}
                    <td style={{ padding: '15px' }}>
                      <span style={{
                        background: getStatusColor(s.status).bg,
                        color: getStatusColor(s.status).text,
                        padding: '4px 12px',
                        borderRadius: '20px',
                        fontSize: '12px',
                        fontWeight: 'bold'
                      }}>
                        {/* Using replace('_', ' ') handles 'in_transit' perfectly */}
                        {s.status?.toUpperCase().replace('_', ' ')}
                      </span>
                    </td>

                    {/* 4. New Column: Actions (Delete Button) */}
                    <td style={{ padding: '15px' }}>
                      {Number(currentUser?.user_id) == 1 && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation(); // Prevents clicking delete from opening the shipment details
                            handleDeleteShipment(s.id);
                          }}
                          style={{
                            color: '#ef4444',
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            fontWeight: '600',
                            fontSize: '13px'
                          }}
                        >
                          Delete
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {filteredResults.length === 0 && (

                  <tr>

                    <td colSpan="4" style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>

                      No shipments found matching your search.

                    </td>

                  </tr>

                )}
              </tbody>
            </table>
          </div>

          {selectedShipment && (
            <div style={{ background: 'white', padding: '24px', borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
              <h3 style={{ marginBottom: '15px' }}>Shipment Details</h3>
              <div style={{ marginBottom: '25px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '10px', fontWeight: 'bold', color: '#64748b' }}>
                  <span>PENDING</span>
                  <span>TRANSIT</span>
                  <span>DELIVERED</span>
                </div>
                <div style={{ height: '8px', background: '#f1f5f9', borderRadius: '4px' }}>
                  <div style={{
                    height: '100%',
                    width: getProgressWidth(selectedShipment.status),
                    background: '#3b82f6',
                    borderRadius: '4px',
                    transition: 'width 0.4s ease'
                  }} />
                </div>
              </div>
              <p style={{ fontSize: '14px' }}><strong>Tracking:</strong> {selectedShipment.tracking_number}</p>

              {/* --- NEW: Estimated Delivery Date --- */}
              <p style={{ fontSize: '14px', marginTop: '0px', color: '#475569' }}>
                <strong>Est. Delivery:</strong> {selectedShipment.estimated_delivery ?
                  new Date(selectedShipment.estimated_delivery).toLocaleDateString('en-GB').replace(/\//g, '-') :
                  'Not Set'}
              </p>

              <label style={miniLabel}>Update Status</label>
              <select
                className="form-control"
                value={selectedShipment.status}
                onChange={(e) => updateStatus(selectedShipment.tracking_number, e.target.value)}
                disabled={Number(currentUser?.user_id) !== 1} // THIS IS THE KEY LINE
                style={{
                  opacity: Number(currentUser?.user_id) !== 1 ? 0.7 : 1,
                  cursor: Number(currentUser?.user_id) !== 1 ? 'not-allowed' : 'default',
                  backgroundColor: Number(currentUser?.user_id) !== 1 ? '#f8fafc' : '#fff'
                }}
              >
                <option value="pending">Pending</option>
                <option value="in_transit">In Transit</option>
                <option value="out_for_delivery">Out for Delivery</option>
                <option value="delivered">Delivered</option>
              </select>

              <h4>Status History</h4>
              <div style={{ borderLeft: '2px solid #e2e8f0', paddingLeft: '15px', marginTop: '10px' }}>
                {selectedShipment.logs?.map((log, i) => (
                  <div key={i} style={{ marginBottom: '12px' }}>
                    <div style={{ fontSize: '12px', fontWeight: 'bold', color: getStatusColor(log.status).text }}>{log.status.toUpperCase()}</div>
                    <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>
                      {new Date(log.updated_at).toLocaleDateString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: true
                      })}
                    </div>
                  </div>
                ))}
              </div>
              <button onClick={() => setSelectedShipment(null)} style={{ width: '100%', marginTop: '20px', padding: '10px', borderRadius: '8px', cursor: 'pointer' }}>Close Panel</button>
              {/* Inside your selectedShipment block, below the Close button or Status History */}
              {Number(currentUser?.user_id) == 1 && (
                <button
                  onClick={() => handleDeleteShipment(selectedShipment.tracking_number)}
                  style={{
                    width: '100%',
                    marginTop: '10px',
                    padding: '12px',
                    borderRadius: '10px',
                    border: '1px solid #fee2e2',
                    background: '#fef2f2',
                    color: '#dc2626',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                    fontSize: '13px',
                    transition: 'all 0.2s'
                  }}
                  onMouseOver={(e) => (e.target.style.background = '#fee2e2')}
                  onMouseOut={(e) => (e.target.style.background = '#fef2f2')}
                >
                  Delete Shipment
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {isModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div style={{ background: 'white', padding: '30px', borderRadius: '16px', width: '400px' }}>
            <h2 style={{ marginBottom: '20px' }}>New Package</h2>
            <input value={newItemName} onChange={e => setNewItemName(e.target.value)} placeholder="Description" style={modalInput} />
            <input value={senderAddress} onChange={e => setSenderAddress(e.target.value)} placeholder="Source Address" style={modalInput} />
            <input value={receiverAddress} onChange={e => setReceiverAddress(e.target.value)} placeholder="Delivery Address" style={modalInput} />
            <label style={{ fontSize: '12px', fontWeight: 'bold', color: '#64748b' }}>ESTIMATED DELIVERY</label>
            <input
              type="date"
              style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', marginTop: '5px' }}
              value={estimatedDelivery}
              onChange={(e) => setestimatedDelivery(e.target.value)}
              required
            />
            <label style={miniLabel}>Consumer (User ID)</label>
            <input
              type="number"
              value={consumerId}
              onChange={(e) => setConsumerId(e.target.value)}
              placeholder="Enter Receiver User ID (e.g. 2)"
              style={modalInput}
            />
            <div style={{ display: 'flex', gap: '12px', marginTop: '20px', width: '100%' }}>
              <button
                onClick={() => {
                  resetForm();          // <--- Clear fields when canceling
                  setIsModalOpen(false);
                }}
                style={{
                  flex: 1,
                  padding: '12px',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  background: '#f8fafc',
                  color: '#64748b',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                onMouseOver={(e) => (e.target.style.background = '#f1f5f9')}
                onMouseOut={(e) => (e.target.style.background = '#f8fafc')}
              >
                Cancel
              </button>

              <button
                onClick={handleCreateShipment} disabled={isSaving}
                style={{
                  flex: 1,
                  backgroundColor: isSaving ? '#94a3b8' : '#2563eb',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '12px',
                  fontWeight: '600',
                  cursor: isSaving ? 'not-allowed' : 'pointer',
                  boxShadow: '0 4px 6px -1px rgba(37, 99, 235, 0.2)',
                  transition: 'all 0.2s'
                }}
                onMouseOver={(e) => (e.target.style.background = '#1d4ed8')}
                onMouseOut={(e) => (e.target.style.background = '#2563eb')}
              >
                Create {isSaving ? "Creating Shipment..." : "Create"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}




export default App;