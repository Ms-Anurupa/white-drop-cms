import { useNavigate } from "react-router-dom";
import { Sparkles } from "lucide-react";

const OfferHeader = () => {
    const navigate = useNavigate();

    const handleCreateOffer = () => {
        navigate("/dashboard/offers/create");
    };

    return (
        <div className="relative overflow-hidden rounded-xl border border-[#E5E7F0] bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="pointer-events-none absolute -top-20 -right-20 h-40 w-40 rounded-full bg-[#6655DF]/8 blur-[60px] dark:bg-[#6655DF]/20" />

            <div className="relative flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <h1 className="cms-page-title">
                            Offer Engine
                        </h1>
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/70 bg-emerald-50/70 px-2 py-0.5 dark:border-emerald-800/70 dark:bg-emerald-950/50">
                            <span className="relative flex h-1.5 w-1.5">
                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#059669] opacity-60 dark:bg-emerald-400" />
                                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#059669] dark:bg-emerald-400" />
                            </span>
                            <span
                                className="text-[9px] font-medium uppercase tracking-[0.14em] text-[#059669] dark:text-emerald-400"
                                style={{ fontFamily: "'JetBrains Mono', monospace" }}
                            >
                                Live
                            </span>
                        </span>
                    </div>

                    <p className="cms-page-subtitle">
                        Configure and monitor every live promotion rule in real time
                    </p>
                </div>

                <button
                    type="button"
                    onClick={handleCreateOffer}
                    className="group relative flex h-9 w-fit shrink-0 cursor-pointer items-center gap-1.5 overflow-hidden rounded-lg bg-gradient-to-r from-[#6655DF] to-[#4F3FCB] px-3.5 text-xs font-semibold text-white shadow-[0_1px_2px_rgba(102,85,223,0.12),0_4px_12px_-4px_rgba(102,85,223,0.4)] transition-all hover:shadow-[0_1px_2px_rgba(102,85,223,0.18),0_8px_18px_-4px_rgba(102,85,223,0.5)] active:scale-[0.98]"
                >
                    <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                    <Sparkles size={13} strokeWidth={2.25} />
                    Create New offer
                </button>
            </div>
        </div>
    );
};

export default OfferHeader;
