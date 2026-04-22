import React, { useState } from 'react';
import axios from 'axios';

const Register = ({ onSwitchToLogin }) => {
    const [step, setStep] = useState(1);
    const [formData, setFormData] = useState({ username: '', password: '' });
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [userId, setUserId] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    // Helper to extract first error message from DRF responses
    const parseError = (err) => {
        const data = err.response?.data;
        if (!data) return 'Server error. Check Django terminal.';
        if (data.error) return data.error;
        if (typeof data === 'string') return data;
        // DRF serializer validation errors: { username: ["..."], email: ["..."] }
        const firstKey = Object.keys(data)[0];
        if (firstKey) {
            const val = data[firstKey];
            return Array.isArray(val) ? `${firstKey}: ${val[0]}` : String(val);
        }
        return 'Something went wrong.';
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setSuccess('');
        try {
            const res = await axios.post(
                'http://127.0.0.1:8000/api/user/register/',
                { ...formData, email }
            );
            setUserId(res.data.user_id);
            setStep(2);
            setSuccess('OTP sent! Check the Django terminal for your code.');
        } catch (err) {
            setError(parseError(err));
        } finally {
            setLoading(false);
        }
    };

    const handleVerify = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setSuccess('');
        try {
            await axios.post(
                'http://127.0.0.1:8000/api/user/verify_otp/',
                { user_id: userId, otp }
            );
            setSuccess('Account verified! Redirecting to login...');
            setTimeout(() => onSwitchToLogin(), 1500);
        } catch (err) {
            setError(parseError(err));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', background: '#f0f2f5', fontFamily: 'sans-serif' }}>
            <div style={{ background: 'white', padding: '40px', borderRadius: '12px', boxShadow: '0 8px 24px rgba(0,0,0,0.1)', width: '100%', maxWidth: '360px' }}>
                <h2 style={{ textAlign: 'center', color: '#1a73e8', margin: '0 0 10px 0' }}>LogiTrack Pro</h2>
                <p style={{ textAlign: 'center', color: '#666', fontSize: '14px', marginBottom: '30px' }}>
                    {step === 1 ? 'Create your professional account' : 'Verify your email'}
                </p>

                {error && (
                    <div style={{ background: '#ffeef0', color: '#d93025', padding: '10px', borderRadius: '4px', marginBottom: '20px', fontSize: '13px', textAlign: 'center' }}>
                        {error}
                    </div>
                )}
                {success && (
                    <div style={{ background: '#e6f4ea', color: '#137333', padding: '10px', borderRadius: '4px', marginBottom: '20px', fontSize: '13px', textAlign: 'center' }}>
                        {success}
                    </div>
                )}

                <form
                    onSubmit={step === 1 ? handleRegister : handleVerify}
                    style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}
                >
                    {step === 1 ? (
                        <>
                            <div style={inputWrapper}>
                                <label style={labelStyle}>Username</label>
                                <input
                                    style={inputStyle}
                                    type="text"
                                    value={formData.username}
                                    onChange={e => setFormData({ ...formData, username: e.target.value })}
                                    required
                                />
                            </div>
                            <div style={inputWrapper}>
                                <label style={labelStyle}>Email</label>
                                <input
                                    style={inputStyle}
                                    type="email"
                                    value={email}
                                    onChange={e => setEmail(e.target.value)}
                                    required
                                />
                            </div>
                            <div style={inputWrapper}>
                                <label style={labelStyle}>Password</label>
                                <input
                                    style={inputStyle}
                                    type="password"
                                    value={formData.password}
                                    onChange={e => setFormData({ ...formData, password: e.target.value })}
                                    required
                                    minLength={6}
                                />
                            </div>
                        </>
                    ) : (
                        <div style={inputWrapper}>
                            <label style={labelStyle}>6-Digit OTP</label>
                            <input
                                style={inputStyle}
                                type="text"
                                placeholder="000000"
                                value={otp}
                                onChange={e => setOtp(e.target.value)}
                                maxLength={6}
                                required
                            />
                        </div>
                    )}
                    <button type="submit" style={btnStyle} disabled={loading}>
                        {loading ? 'Connecting...' : (step === 1 ? 'Register' : 'Verify OTP')}
                    </button>
                </form>

                {step === 2 && (
                    <button
                        onClick={() => { setStep(1); setOtp(''); setError(''); setSuccess(''); }}
                        style={{ background: 'none', border: 'none', color: '#666', cursor: 'pointer', marginTop: '10px', width: '100%', fontSize: '13px' }}
                    >
                        ← Back to registration
                    </button>
                )}

                <button
                    onClick={onSwitchToLogin}
                    style={{ background: 'none', border: 'none', color: '#1a73e8', cursor: 'pointer', marginTop: '20px', width: '100%', fontSize: '14px' }}
                >
                    Already have an account? <strong>Login</strong>
                </button>
            </div>
        </div>
    );
};

// Quick Styles
const inputWrapper = { display: 'flex', flexDirection: 'column', gap: '5px' };
const labelStyle = { fontSize: '12px', fontWeight: 'bold', color: '#555' };
const inputStyle = { padding: '12px', border: '1px solid #ddd', borderRadius: '6px', fontSize: '15px' };
const btnStyle = { padding: '14px', background: '#1a73e8', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' };

export default Register;