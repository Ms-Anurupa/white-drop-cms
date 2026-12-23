/* eslint-disable react-hooks/preserve-manual-memoization */
import { useNavigate } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  Download,
  Pencil,
  Trash2,
  PackageSearch,
} from "lucide-react";
import productDataStore from "../../zustand/Store/productDataStore";
import { toast } from "react-toastify";
import { useConfirm } from "../../components/ConfirmProvider";

const PAGE_SIZE_OPTIONS = [10, 25, 50];

import { SplitButton, SplitButtonItem } from "../../components/SplitButton"; // adjust path
import Loader from "../../components/Loader";
import { resolveFirebaseUrl } from "../../utils/resolveUrl";
import {
  DataTable,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/DataTable";
import TablePagination from "@/components/ui/TablePagination";

const PRODUCT_STATUSES = ["ACTIVE", "INACTIVE", "COMING_SOON"];

const PRODUCT_STATUS_LABEL = {
  ACTIVE: "Active",
  INACTIVE: "Inactive",
  COMING_SOON: "Coming soon",
};

const PRODUCT_STATUS_DOT = {
  ACTIVE: "bg-emerald-500",
  INACTIVE: "bg-gray-400 dark:bg-slate-500",
  COMING_SOON: "bg-blue-500",
};

const Product = () => {
  const navigate = useNavigate();
  const { confirm } = useConfirm();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const {
    products,
    getAllProducts,
    deleteProductById,
    hardDeleteProduct,
    exportProductDetails,
  } = productDataStore();
  const [loading, setLoading] = useState(false);

  // fetch data
  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        await getAllProducts();
      } catch (error) {
        console.log(error);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [getAllProducts]);

  const filtered = useMemo(
    () =>
      products.filter(
        (p) =>
          p.product_name.toLowerCase().includes(search.toLowerCase()) ||
          p.catch_phrase.toLowerCase().includes(search.toLowerCase()),
      ),
    [products, search],
  );

  const hydratedProducts = useMemo(
    () => filtered.map((p) => ({ ...p, variant: p.variants?.[0] || {} })),
    [filtered],
  );

  const totalPages = Math.max(Math.ceil(hydratedProducts.length / pageSize), 1);
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * pageSize;
  const paginated = hydratedProducts.slice(start, start + pageSize);

  const inStock = products.filter((p) =>
    p.variants?.some((v) => v.availability),
  ).length;

  const outOfStock = products.filter((p) =>
    p.variants?.every((v) => !v.availability),
  ).length;

  const handleStatusChange = async (productId, status) => {
    try {
      await deleteProductById({ productId, status });
      await getAllProducts();
      toast.success("Status updated");
    } catch {
      toast.error("Failed to update status");
    }
  };

  const handleHardDelete = async (productId) => {
    try {
      const confirmMessage = await confirm({
        title: "Delete product",
        message: "This will permanently delete the product. Continue?",
      });

      if (!confirmMessage) return;
      await hardDeleteProduct({ productId });

      toast.success("Product deleted");
      getAllProducts();
    } catch {
      toast.error("Failed to delete product");
    }
  };

  const handleExport = async () => {
    try {
      const file = await exportProductDetails();
      const url = window.URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = "products.xlsx";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success("Products exported successfully");
    } catch {
      toast.error("Failed to export data");
    }
  };

  if (loading) {
    return <Loader text="Loading Product Details..." />;
  }

  return (
    <div className="cms-page-locked">
      {/* ── HEADER ── */}
      <div className="flex shrink-0 flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="cms-page-title">
            Product Management
          </h1>
          <p className="cms-page-subtitle">
            Manage inventory, pricing &amp; availability
          </p>
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap gap-2 items-stretch sm:items-center w-full lg:w-auto">
          <div className="relative w-full sm:w-60">
            <Search
              size={14}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500"
            />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search products…"
              className="w-full h-8 pl-8 pr-3 text-xs rounded-md bg-white border border-gray-200 placeholder:text-gray-400 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-100 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition"
            />
          </div>

          <div className="flex gap-2 w-full sm:w-auto">
            <button
              onClick={() => navigate("/dashboard/product/addProduct")}
              className="flex-1 sm:flex-none cursor-pointer inline-flex items-center justify-center gap-1.5 h-8 px-3 text-xs font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700 transition shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
            >
              <Plus size={14} />
              Add product
            </button>

            <button
              onClick={handleExport}
              className="flex-1 sm:flex-none cursor-pointer inline-flex items-center justify-center gap-1.5 h-8 px-3 text-xs font-medium bg-white text-gray-700 border border-gray-200 rounded-md hover:bg-gray-50 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-800 transition shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
            >
              <Download size={14} />
              Export
            </button>
          </div>
        </div>
      </div>

      {/* ── STAT CARDS ── */}
      <div className="grid shrink-0 grid-cols-1 sm:grid-cols-3 gap-1.5 sm:gap-2">
        <StatCard label="Total products" value={products.length} />
        <StatCard
          label="In stock"
          value={inStock}
          valueClass="text-emerald-600 dark:text-emerald-400"
          dotClass="bg-emerald-500"
        />
        <StatCard
          label="Out of stock"
          value={outOfStock}
          valueClass="text-red-600 dark:text-red-400"
          dotClass="bg-red-500"
        />
      </div>

      {/* TABLE CARD */}
      <DataTable
        fillHeight
        stickyHeader
        fixed
        density="compact"
        scrollClassName={paginated.length >= 5 ? "lg:min-h-[220px]" : ""}
        mobileBreakpoint="sm"
        mobileView={
          paginated.length === 0 ? (
            <EmptyState />
          ) : (
            paginated.map((item, index) => (
              <div
                key={item.product_id}
                className="p-3 hover:bg-slate-50 dark:hover:bg-slate-800/60"
              >
                <div className="flex justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-slate-400 dark:text-slate-500 shrink-0">
                        #{start + index + 1}
                      </span>
                      <h3 className="text-[13px] font-medium text-slate-900 dark:text-slate-100 truncate">
                        {item.product_name}
                      </h3>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {item.catch_phrase}
                    </p>
                    <div className="mt-1.5 flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-[13px] text-slate-900 dark:text-slate-100">
                        ₹{item.variant?.price ?? item.price}
                      </span>
                      <StatusPill available={item.variant?.availability} />
                    </div>
                  </div>
                  <img
                    src={resolveFirebaseUrl({
                      folderName: "productImages",
                      fileName: item?.product_images?.[0],
                    })}
                    alt={item.product_name}
                    className="w-12 h-12 rounded-md object-cover shrink-0 border border-slate-100 dark:border-slate-800"
                  />
                </div>

                <div className="flex gap-2 mt-2.5">
                  <button
                    onClick={() =>
                      navigate(
                        `/dashboard/product/editProduct/${item.product_id}`,
                      )
                    }
                    className="flex-1 h-8 text-xs font-medium rounded-md border border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 inline-flex items-center justify-center gap-1.5"
                  >
                    <Pencil size={12} />
                    Edit
                  </button>
                  <button
                    onClick={() => handleHardDelete(item.product_id)}
                    className="flex-1 h-8 text-xs font-medium rounded-md border border-red-100 text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/60 inline-flex items-center justify-center gap-1.5"
                  >
                    <Trash2 size={12} />
                    Delete
                  </button>
                </div>
              </div>
            ))
          )
        }
        footer={
          <TablePagination
            page={currentPage}
            totalPages={totalPages}
            totalItems={filtered.length}
            pageSize={pageSize}
            pageSizeOptions={PAGE_SIZE_OPTIONS}
            loading={loading}
            onPageChange={(nextPage) => setPage(nextPage)}
            onPageSizeChange={(nextSize) => {
              setPageSize(nextSize);
              setPage(1);
            }}
          />
        }
      >
        <colgroup>
          <col className="w-16" />
          <col />
          <col className="hidden md:table-column" />
          <col className="w-16" />
          <col className="w-24" />
          <col className="w-28" />
          <col className="hidden md:table-column w-20" />
          <col className="w-40" />
          <col className="w-24" />
        </colgroup>

        <TableHeader>
          <TableRow noHover>
            {[
              { label: "Sl No.", cls: "" },
              { label: "Name", cls: "" },
              { label: "Catch phrase", cls: "hidden md:table-cell" },
              { label: "Image", cls: "" },
              { label: "Price", cls: "" },
              { label: "Availability", cls: "" },
              { label: "Unit", cls: "hidden md:table-cell" },
              { label: "Status", cls: "" },
              { label: "Actions", cls: "" },
            ].map((h) => (
              <TableHead key={h.label} className={h.cls}>
                {h.label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>

        <TableBody>
          {paginated?.length === 0 ? (
            <TableRow noHover>
              <TableCell colSpan={9} className="p-0">
                <EmptyState />
              </TableCell>
            </TableRow>
          ) : (
            paginated.map((item, index) => (
              <TableRow key={item.product_id}>
                <TableCell numeric muted>
                  {start + index + 1}
                </TableCell>

                <TableCell
                  truncate
                  className="font-medium text-slate-900 dark:text-slate-100"
                  title={item.product_name}
                >
                  {item.product_name}
                </TableCell>

                <TableCell
                  truncate
                  muted
                  className="hidden md:table-cell"
                  title={item.catch_phrase}
                >
                  {item.catch_phrase}
                </TableCell>

                <TableCell>
                  <img
                    src={resolveFirebaseUrl({
                      folderName: "productImages",
                      fileName: item?.product_images?.[0],
                    })}
                    alt={item.product_name}
                    className="w-9 h-9 rounded-md object-cover border border-slate-100 dark:border-slate-800"
                  />
                </TableCell>

                <TableCell
                  numeric
                  className="font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap"
                >
                  ₹{item.variant?.price ?? "-"}
                </TableCell>

                <TableCell>
                  <StatusPill available={item.variant?.availability} />
                </TableCell>

                <TableCell muted className="hidden md:table-cell whitespace-nowrap">
                  {item.variant?.unit ?? "-"}
                </TableCell>

                <TableCell>
                  <ProductStatusSelect
                    status={item.status}
                    onChange={(newStatus) =>
                      handleStatusChange(item.product_id, newStatus)
                    }
                  />
                </TableCell>

                <TableCell>
                  <div className="flex gap-1.5">
                    <button
                      title="Edit product"
                      aria-label="Edit product"
                      onClick={() =>
                        navigate(
                          `/dashboard/product/editProduct/${item.product_id}`,
                        )
                      }
                      className="p-1.5 cursor-pointer rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-slate-100 transition"
                    >
                      <Pencil size={13} />
                    </button>

                    <button
                      title="Delete product"
                      aria-label="Delete product"
                      onClick={() => handleHardDelete(item.product_id)}
                      className="p-1.5 cursor-pointer rounded-md border border-red-100 text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:bg-slate-800 dark:text-red-400 dark:hover:bg-red-950/60 transition"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </DataTable>
    </div>
  );
};

const StatusPill = ({ available }) => (
  <span
    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium whitespace-nowrap ${
      available
        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
        : "bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-300"
    }`}
  >
    <span
      className={`w-1.5 h-1.5 rounded-full ${
        available ? "bg-emerald-500" : "bg-red-500"
      }`}
    />
    {available ? "In stock" : "Out of stock"}
  </span>
);

const EmptyState = () => (
  <div className="flex flex-col items-center justify-center gap-1.5 py-10 text-gray-400 dark:text-slate-500">
    <PackageSearch size={28} className="text-gray-300 dark:text-slate-600" />
    <p className="text-[13px] font-medium text-gray-500 dark:text-slate-400">No products found</p>
    <p className="text-[11px] text-gray-400 dark:text-slate-500">
      Try adjusting your search or add a new product
    </p>
  </div>
);

const StatCard = ({ label, value, valueClass = "text-gray-900 dark:text-slate-100", dotClass }) => (
  <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-lg px-3 py-1.5 shadow-xs flex items-center justify-between gap-2">
    <div className="flex items-center gap-1.5 min-w-0">
      {dotClass && (
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotClass}`} />
      )}
      <p className="text-[10px] font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider truncate">
        {label}
      </p>
    </div>
    <p className={`text-base font-bold leading-snug tabular-nums ${valueClass}`}>
      {value}
    </p>
  </div>
);

const ProductStatusSelect = ({
  status,
  onChange,
  disabled,
  className = "w-full min-w-36 h-8 text-xs whitespace-nowrap",
}) => {
  const current = status ?? "ACTIVE";

  return (
    <SplitButton
      variant="outline"
      disabled={disabled}
      className={className}
      onClick={() => {}}
      menuContent={
        <>
          {PRODUCT_STATUSES.map((s) => (
            <SplitButtonItem key={s} onClick={() => onChange(s)}>
              <div className="flex w-full items-center justify-between gap-3 text-xs whitespace-nowrap">
                <div className="flex items-center gap-2">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${PRODUCT_STATUS_DOT[s]}`}
                  />
                  <span>{PRODUCT_STATUS_LABEL[s]}</span>
                </div>
                {current === s && <span className="text-blue-600 dark:text-blue-400">✓</span>}
              </div>
            </SplitButtonItem>
          ))}
        </>
      }
    >
      <div className="flex items-center gap-1 whitespace-nowrap">
        <span
          className={`h-1.5 w-1.5 rounded-full ${PRODUCT_STATUS_DOT[current]}`}
        />
        <span>{PRODUCT_STATUS_LABEL[current]}</span>
      </div>
    </SplitButton>
  );
};
export default Product;
