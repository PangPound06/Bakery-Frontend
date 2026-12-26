import type { ComponentProps } from "react";
import { branchNameOf } from "@/components/admin/branch/useBranchScope";
import Pagination from "@/components/ui/Pagination";
import { adminPaymentStatusBadge } from "@/lib/payment";
import { receiveSummary } from "@/lib/receive";
import ActionButtons from "./ActionButtons";
import {
  channelBadge,
  customerNameOf,
  formatDateTime,
  formatPrice,
  nextActionsFor,
  orderCodeOf,
  orderStatusBadge,
  slipUrlOf,
} from "./orderUtils";
import type { Order, OrderAction } from "./types";

const COLUMNS = ["#ID", "ลูกค้า", "ยอดรวม", "ชำระเงิน", "สถานะ", "วันที่"];

interface Props {
  orders: Order[];
  updating: boolean;
  onOpen: (orderId: number) => void;
  onAction: (order: Order, action: OrderAction) => void;
  onViewSlip: (url: string) => void;
  pagination: ComponentProps<typeof Pagination>;
}

export default function OrderTable({ orders, updating, onOpen, onAction, onViewSlip, pagination }: Props) {
  return (
    <div className="bg-white rounded-2xl overflow-hidden shadow-md">
      {/* iPad (< xl): การ์ดละ 1 ออเดอร์ · จอคอม (xl): ตาราง — ตารางออเดอร์มี 7 คอลัมน์ กว้างเกิน iPad แนวนอน */}
      <ul className="xl:hidden grid lg:grid-cols-2 divide-y lg:divide-y-0 divide-amber-100">
        {orders.map((order) => (
          <OrderCard
            key={order.id}
            order={order}
            updating={updating}
            onOpen={onOpen}
            onAction={onAction}
            onViewSlip={onViewSlip}
          />
        ))}
      </ul>

      <div className="hidden xl:block overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-amber-500">
              {COLUMNS.map((title) => (
                <th key={title} className="px-4 py-4 text-left text-sm font-semibold text-white">
                  {title}
                </th>
              ))}
              <th className="px-4 py-4 text-center text-sm font-semibold text-white">จัดการ</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order, index) => (
              <OrderRow
                key={order.id}
                order={order}
                striped={index % 2 === 1}
                updating={updating}
                onOpen={onOpen}
                onAction={onAction}
                onViewSlip={onViewSlip}
              />
            ))}
          </tbody>
        </table>
      </div>

      {orders.length === 0 && (
        <div className="text-center py-12">
          <div className="text-6xl mb-4">📭</div>
          <p className="text-gray-500">ไม่พบคำสั่งซื้อ</p>
        </div>
      )}

      {/* แถบเปลี่ยนหน้า — อยู่ในการ์ดแถวล่างสุด ไม่ใช่ลอยข้างนอก */}
      <Pagination {...pagination} tone="admin" />
    </div>
  );
}

interface RowProps extends Omit<Props, "orders" | "pagination"> {
  order: Order;
  striped: boolean;
}

/** ชิ้นส่วนที่ใช้ทั้งแถวตารางและการ์ด */
function CustomerInfo({ order }: { order: Order }) {
  const channel = channelBadge(order.orderType);
  return (
    <>
      <p className="font-medium text-amber-700 text-sm">{customerNameOf(order)}</p>
      <p className="text-xs text-gray-500 truncate" title={order.email}>{order.email}</p>
      <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-medium whitespace-nowrap ${channel.className}`}>
        {channel.text}
      </span>
      {order.orderType !== "dine-in" && <p className="mt-1 text-xs text-gray-600">{receiveSummary(order)}</p>}
      <p className="mt-0.5 text-xs text-gray-600">🏪 {branchNameOf(order)}</p>
    </>
  );
}

function PaymentInfo({ order, onViewSlip }: { order: Order; onViewSlip: (url: string) => void }) {
  const payment = adminPaymentStatusBadge(order.paymentStatus);
  return (
    <div className="space-y-1">
      <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${payment.className}`}>{payment.text}</span>
      {order.slipImage && (
        <button
          onClick={() => onViewSlip(slipUrlOf(order.slipImage))}
          className="block text-xs text-blue-600 hover:underline whitespace-nowrap"
        >
          🧾 ดูสลิป
        </button>
      )}
    </div>
  );
}

function StatusBadge({ order }: { order: Order }) {
  const status = orderStatusBadge(order.orderStatus, order.orderType);
  return (
    <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${status.className}`}>
      {status.icon} {status.text}
    </span>
  );
}

function OrderActions({ order, updating, onOpen, onAction, layout }: Omit<RowProps, "striped" | "onViewSlip"> & { layout: "column" | "row" }) {
  return (
    <div className={layout === "column" ? "flex flex-col gap-1" : "flex flex-wrap items-center gap-2"}>
      <button
        onClick={() => onOpen(order.id)}
        className="px-3 py-1.5 bg-amber-100 text-amber-700 rounded-lg hover:bg-amber-200 text-xs font-medium whitespace-nowrap"
      >
        🔍 รายละเอียด
      </button>
      <ActionButtons
        actions={nextActionsFor(order)}
        disabled={updating}
        onRun={(action) => onAction(order, action)}
        variant="compact"
      />
    </div>
  );
}

function OrderCard({ order, updating, onOpen, onAction, onViewSlip }: Omit<RowProps, "striped">) {
  return (
    <li className="p-4 space-y-3 border-amber-100 lg:border-b lg:odd:border-r">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-bold text-amber-800">#{orderCodeOf(order)}</p>
          <p className="text-xs text-gray-500">{formatDateTime(order.createdAt)}</p>
        </div>
        <p className="text-lg font-semibold text-amber-600 whitespace-nowrap">฿{formatPrice(order.total)}</p>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
        <div className="min-w-0">
          <CustomerInfo order={order} />
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <StatusBadge order={order} />
          <PaymentInfo order={order} onViewSlip={onViewSlip} />
        </div>
      </div>
      <OrderActions order={order} updating={updating} onOpen={onOpen} onAction={onAction} layout="row" />
    </li>
  );
}

function OrderRow({ order, striped, updating, onOpen, onAction, onViewSlip }: RowProps) {
  return (
    <tr className={`border-b border-amber-100 hover:bg-amber-50 ${striped ? "bg-amber-50/50" : "bg-white"}`}>
      <td className="px-4 py-4 font-bold text-amber-800 whitespace-nowrap">#{orderCodeOf(order)}</td>
      <td className="px-4 py-4">
        <CustomerInfo order={order} />
      </td>
      <td className="px-4 py-4 font-semibold text-amber-600 whitespace-nowrap">฿{formatPrice(order.total)}</td>
      <td className="px-4 py-4">
        <PaymentInfo order={order} onViewSlip={onViewSlip} />
      </td>
      <td className="px-4 py-4">
        <StatusBadge order={order} />
      </td>
      <td className="px-4 py-4 text-xs text-gray-500">{formatDateTime(order.createdAt)}</td>
      <td className="px-4 py-4">
        <OrderActions order={order} updating={updating} onOpen={onOpen} onAction={onAction} layout="column" />
      </td>
    </tr>
  );
}
