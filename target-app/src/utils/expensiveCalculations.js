export const calculateStatistics = (data) => {
  // Intentional expensive calculation traversing the array multiple times
  const totalUsers = data.length;
  
  // O(N) operation
  const totalRevenue = data.reduce((acc, user) => acc + user.revenue, 0);
  
  // O(N) operation
  const totalOrders = data.reduce((acc, user) => acc + user.orders, 0);
  
  // Another O(N) operation simulating complex processing
  const activeUsers = data.filter(user => user.status === 'Active').length;
  
  const conversionRate = totalUsers > 0 ? ((activeUsers / totalUsers) * 100).toFixed(2) + '%' : '0%';

  // Introduce artificial minor delay (not blocking but just lots of loops)
  // to make the calculation noticeably slow but not frozen.
  let dummy = 0;
  for (let i = 0; i < 100000; i++) {
    dummy += Math.random();
  }

  return {
    totalUsers,
    totalRevenue,
    totalOrders,
    conversionRate,
    _dummy: dummy
  };
};
