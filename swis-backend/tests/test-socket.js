// test-socket.js
const { io } = require('socket.io-client');

const socket = io('http://localhost:4000', {
  auth: { token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJlN2I0MGU3ZS1jYzI1LTRkMDgtYmRjZC1kYmMzMDQ0ZDRjZWQiLCJlbWFpbCI6ImFkbWluQHN3aXMubG9jYWwiLCJyb2xlIjoiQURNSU5JU1RSQVRPUiIsInBlcm1pc3Npb25zIjpbInVzZXJzLmNyZWF0ZSIsInVzZXJzLnJlYWQiLCJ1c2Vycy51cGRhdGUiLCJ1c2Vycy5kZWxldGUiLCJ2ZWhpY2xlcy5jcmVhdGUiLCJ2ZWhpY2xlcy5yZWFkIiwidmVoaWNsZXMudXBkYXRlIiwidmVoaWNsZXMuZGVsZXRlIiwiZHJpdmVycy5jcmVhdGUiLCJkcml2ZXJzLnJlYWQiLCJkcml2ZXJzLnVwZGF0ZSIsImRyaXZlcnMuZGVsZXRlIiwicm91dGVzLmNyZWF0ZSIsInJvdXRlcy5yZWFkIiwicm91dGVzLnVwZGF0ZSIsInJvdXRlcy5kZWxldGUiLCJjb250YWluZXJzLmNyZWF0ZSIsImNvbnRhaW5lcnMucmVhZCIsImNvbnRhaW5lcnMudXBkYXRlIiwiY29udGFpbmVycy5kZWxldGUiLCJtYWludGVuYW5jZS5jcmVhdGUiLCJtYWludGVuYW5jZS5yZWFkIiwibWFpbnRlbmFuY2UudXBkYXRlIiwibWFpbnRlbmFuY2UuZGVsZXRlIiwiaW5jaWRlbnRzLmNyZWF0ZSIsImluY2lkZW50cy5yZWFkIiwiaW5jaWRlbnRzLnVwZGF0ZSIsImluY2lkZW50cy5kZWxldGUiLCJjb21wbGFpbnRzLmNyZWF0ZSIsImNvbXBsYWludHMucmVhZCIsImNvbXBsYWludHMudXBkYXRlIiwiY29tcGxhaW50cy5kZWxldGUiLCJyZXBvcnRzLmNyZWF0ZSIsInJlcG9ydHMucmVhZCIsInJlcG9ydHMudXBkYXRlIiwicmVwb3J0cy5kZWxldGUiLCJhdWRpdF9sb2dzLmNyZWF0ZSIsImF1ZGl0X2xvZ3MucmVhZCIsImF1ZGl0X2xvZ3MudXBkYXRlIiwiYXVkaXRfbG9ncy5kZWxldGUiXSwiaWF0IjoxNzg0NDIxMTA1LCJleHAiOjE3ODQ0MjIwMDV9.YnGi4xnn36PC-gQFEeN7OXzak6uXj55-rX8g2p0auPo' }
});

socket.on('connect', () => console.log('✅ Connected:', socket.id));
socket.on('vehicle:position', (data) => console.log('📍 Position update:', data));
socket.on('connect_error', (err) => console.log('❌ Connection error:', err.message));
socket.on('disconnect', () => console.log('Disconnected'));