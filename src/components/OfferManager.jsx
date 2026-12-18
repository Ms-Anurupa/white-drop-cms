import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Plus, ChevronLeft, ChevronRight } from "lucide-react";
import {
  DataTable,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/DataTable";

const PAGE_SIZE = 10;

const INITIAL_OFFERS = [
  {
    id: 1,
    label: "Summer Offer",
    type: "Discount",
    category: "Seasonal",
    products: "Milk, Butter",
    buyQty: 2,
    getQty: 1,
    addedBy: "Admin",
    createdAt: "2026-06-20",
    status: "Active",
  },
  {
    id: 2,
    label: "Winter Offer",
    type: "Combo",
    category: "Festival",
    products: "Ghee, Cheese",
    buyQty: 1,
    getQty: 1,
    addedBy: "Manager",
    createdAt: "2026-06-18",
    status: "Inactive",
  },
];

const OfferManager = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [offers, setOffers] = useState(INITIAL_OFFERS);

  const filtered = offers.filter((o) =>
    o.label.toLowerCase().includes(search.toLowerCase()),
  );

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const start = (page - 1) * PAGE_SIZE;
  const paginated = filtered.slice(start, start + PAGE_SIZE);

  const toggleStatus = (id) => {
    setOffers((prev) =>
      prev.map((o) =>
        o.id === id
          ? {
              ...o,
              status: o.status === "Active" ? "Inactive" : "Active",
            }
          : o,
      ),
    );
  };

  return (
    <div className="cms-page">
      {/* HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="cms-page-title">Offer Manager</h1>
          <p className="cms-page-subtitle">
            Manage all offers & promotions
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          {/* SEARCH */}
          <div className="relative w-full sm:w-56">
            <Search
              size={16}
              className="absolute left-3 top-2.5 text-gray-400 dark:text-slate-500"
            />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search offer..."
              className="w-full pl-9 pr-3 py-2 text-sm border rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none dark:bg-slate-900 dark:border-slate-700 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>

          {/* ADD BUTTON */}
          <button
            onClick={() =>
              navigate("/dashboard/support/offer-manager/add-offer")
            }
            className="flex cursor-pointer items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition"
          >
            <Plus size={16} />
            Add Offer
          </button>
        </div>
      </div>

      {/* TABLE WRAPPER */}
      <DataTable
        mobileBreakpoint="md"
        mobileView={
          <div className="space-y-3 p-3">
            {paginated.map((o) => (
              <div
                key={o.id}
                className="border rounded-xl p-3 space-y-2 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div className="flex justify-between">
                  <h3 className="font-semibold dark:text-slate-100">
                    {o.label}
                  </h3>
                  <span className="text-xs px-2 py-1 rounded bg-green-50 text-green-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    {o.status}
                  </span>
                </div>

                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {o.type} • {o.category}
                </p>

                <p className="text-sm dark:text-slate-200">
                  Products: {o.products}
                </p>

                <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>Buy: {o.buyQty}</span>
                  <span>Get: {o.getQty}</span>
                </div>

                <button
                  onClick={() => toggleStatus(o.id)}
                  className={`w-full mt-2 relative inline-flex h-6 w-11 items-center rounded-full transition ${
                    o.status === "Active"
                      ? "bg-green-500"
                      : "bg-slate-300 dark:bg-slate-700"
                  }`}
                >
                  <span
                    className={`h-4 w-4 bg-white rounded-full transform transition ${
                      o.status === "Active" ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>
        }
      >
        <TableHeader>
          <TableRow noHover>
            {[
              "Sl No.",
              "Offer Label",
              "Type",
              "Category",
              "Products",
              "Buy Qty",
              "Get Qty",
              "Added By",
              "Created",
              "Status",
              "Toggle",
            ].map((h) => (
              <TableHead key={h}>{h}</TableHead>
            ))}
          </TableRow>
        </TableHeader>

        <TableBody>
          {paginated.map((o, i) => (
            <TableRow key={o.id}>
              <TableCell numeric muted>
                {start + i + 1}
              </TableCell>
              <TableCell className="font-medium text-slate-900 dark:text-slate-100">
                {o.label}
              </TableCell>
              <TableCell>{o.type}</TableCell>
              <TableCell>{o.category}</TableCell>
              <TableCell>{o.products}</TableCell>
              <TableCell numeric>{o.buyQty}</TableCell>
              <TableCell numeric>{o.getQty}</TableCell>
              <TableCell>{o.addedBy}</TableCell>
              <TableCell muted>{o.createdAt}</TableCell>

              <TableCell>
                <span
                  className={`text-xs px-2 py-1 rounded-full ${
                    o.status === "Active"
                      ? "bg-green-50 text-green-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                      : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                  }`}
                >
                  {o.status}
                </span>
              </TableCell>

              <TableCell>
                <button
                  onClick={() => toggleStatus(o.id)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                    o.status === "Active"
                      ? "bg-green-500"
                      : "bg-slate-300 dark:bg-slate-700"
                  }`}
                >
                  <span
                    className={`h-4 w-4 bg-white rounded-full transform transition ${
                      o.status === "Active" ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </DataTable>

      {/* PAGINATION */}
      <div className="flex justify-end items-center gap-2">
        <button
          onClick={() => setPage((p) => Math.max(p - 1, 1))}
          className="p-1 cursor-pointer border rounded dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <ChevronLeft size={16} />
        </button>

        <span className="text-sm dark:text-slate-300">
          {page} / {totalPages || 1}
        </span>

        <button
          onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
          className="p-1 cursor-pointer border rounded dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
};

export default OfferManager;
