'use client';
import { useQuery } from '@apollo/client/react';
import { GET_CUSTOMER_ORDERS } from '@/utils/gql/GQL_QUERIES';
import LoadingSpinner from '@/components/LoadingSpinner/LoadingSpinner.component';

interface Order {
  id: string;
  orderNumber: number;
  status: string;
  total: string;
  date: string;
}

/**
 * Customer account component that displays user's orders
 * @function CustomerAccount
 * @returns {JSX.Element} - Rendered component with order history
 */
const CustomerAccount = () => {
  const { loading, error, data } = useQuery<{
    customer: { orders: { nodes: Order[] } | null } | null;
  }>(GET_CUSTOMER_ORDERS);

  if (loading) return <LoadingSpinner />;
  if (error) return <p>Error: {error.message}</p>;

  const orders = data?.customer?.orders?.nodes;

  return (
    <div>
      <h2 className="text-2xl font-semibold mb-4 text-text">Mine ordre</h2>
      {orders && orders.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="min-w-full bg-surface">
            <thead>
              <tr>
                <th scope="col" className="py-2 px-4 border-b">Ordrenummer</th>
                <th scope="col" className="py-2 px-4 border-b">Dato</th>
                <th scope="col" className="py-2 px-4 border-b">Status</th>
                <th scope="col" className="py-2 px-4 border-b">Total</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order: Order) => (
                <tr key={order.id}>
                  <td className="py-2 px-4 border-b">{order.orderNumber}</td>
                  <td className="py-2 px-4 border-b" suppressHydrationWarning>
                    {new Date(order.date).toLocaleDateString('nb-NO')}
                  </td>
                  <td className="py-2 px-4 border-b">{order.status}</td>
                  <td className="py-2 px-4 border-b">{order.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>Du har ingen ordre.</p>
      )}
    </div>
  );
};

export default CustomerAccount;
