import { useState, useRef, useEffect, useLayoutEffect } from "react";
import { createPortal } from "react-dom";
import { LogOut } from "lucide-react";
import authStore from "../zustand/Store/authStore";
import NotificationSidebar, { NotificationBell } from "./NotificationSideBar";
import ThemeToggle from "./ThemeToggle";

const Header = ({ onLogOut }) => {
  const [open, setOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, right: 16, arrowRight: 12 });
  const avatarBtnRef = useRef(null);
  const menuRef = useRef(null);
  const user = authStore((state) => state.user);

  const updatePosition = () => {
    const el = avatarBtnRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setPos({
      top: rect.bottom + 10,
      right: Math.max(12, window.innerWidth - rect.right),
      arrowRight: Math.max(10, Math.round(rect.width / 2 - 6)),
    });
  };

  useLayoutEffect(() => {
    if (open) updatePosition();
  }, [open]);

  // Close user dropdown on outside click or Escape, and keep aligned on scroll/resize
  useEffect(() => {
    if (!open) return undefined;

    const handleClickOutside = (event) => {
      if (avatarBtnRef.current?.contains(event.target)) return;
      if (menuRef.current?.contains(event.target)) return;
      setOpen(false);
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    window.addEventListener("scroll", updatePosition, true);
    window.addEventListener("resize", updatePosition);
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("scroll", updatePosition, true);
      window.removeEventListener("resize", updatePosition);
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const fullName = `${user?.first_name || ""} ${user?.last_name || ""}`.trim();

  return (
    <>
      <header
        className="
          h-14
          shrink-0
          w-full
          bg-white
          dark:bg-slate-900
          border-b
          border-slate-200/70
          dark:border-slate-800
          shadow-sm
          px-3
          sm:px-4
          md:px-6
          flex
          items-center
          justify-between
          relative
          z-50
          transition-colors
        "
      >
        {/* Title */}
        <div className="min-w-0 flex-1">
          {/* 
          <h2 className="text-base sm:text-lg font-semibold text-gray-700 dark:text-slate-200 truncate">
            CMS Dashboard
          </h2> 
          */}
        </div>

        {/* Right section */}
        <div
          className="
            flex
            items-center
            gap-2
            sm:gap-3
            md:gap-4
            shrink-0
            relative
          "
        >
          <ThemeToggle />
          <NotificationBell />

          {/* User Info */}
          <div
            className="
              hidden
              sm:block
              text-right
              min-w-0
              max-w-[180px]
              md:max-w-[240px]
            "
          >
            <p
              className="
                text-sm
                font-medium
                text-gray-700
                dark:text-slate-200
                truncate
              "
              title={fullName}
            >
              {fullName || "User"}
            </p>

            <p
              className="
                text-xs
                text-gray-400
                dark:text-slate-400
                truncate
              "
              title={user?.email}
            >
              {user?.email || ""}
            </p>
          </div>

          {/* Avatar */}
          <div className="relative shrink-0">
            <button
              ref={avatarBtnRef}
              type="button"
              aria-label="User menu"
              aria-haspopup="menu"
              aria-expanded={open}
              onClick={() => {
                setOpen((prev) => !prev);
                setNotificationOpen(false);
              }}
              className="
                w-8
                h-8
                sm:w-9
                sm:h-9
                rounded-full
                bg-blue-100
                dark:bg-blue-950/70
                flex
                items-center
                justify-center
                text-blue-700
                dark:text-blue-300
                font-semibold
                text-sm
                select-none
                cursor-pointer
                hover:bg-blue-200
                dark:hover:bg-blue-900/70
                transition
                focus:outline-none
              "
            >
              {user?.first_name?.charAt(0)?.toUpperCase() || "U"}
            </button>

            {/* Logout Dropdown */}
            {open &&
              createPortal(
                <div
                  ref={menuRef}
                  role="menu"
                  style={{ position: "fixed", top: pos.top, right: pos.right }}
                  className="
                    w-40
                    bg-white
                    dark:bg-slate-900
                    border
                    border-gray-200
                    dark:border-slate-700
                    rounded-xl
                    shadow-xl
                    z-[10050]
                  "
                >
                  {/* Symbolic upward arrow pointing to admin profile avatar */}
                  <span
                    aria-hidden="true"
                    style={{ right: pos.arrowRight }}
                    className="
                      pointer-events-none
                      absolute
                      -top-1.5
                      h-3
                      w-3
                      rotate-45
                      border-l
                      border-t
                      border-gray-200
                      dark:border-slate-700
                      bg-white
                      dark:bg-slate-900
                    "
                  />

                  <div className="relative overflow-hidden rounded-xl bg-white dark:bg-slate-900 p-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setOpen(false);
                        onLogOut?.();
                      }}
                      className="
                        flex
                        w-full
                        cursor-pointer
                        items-center
                        gap-2
                        rounded-lg
                        px-3
                        py-2
                        text-left
                        text-sm
                        font-medium
                        text-red-600
                        dark:text-red-400
                        hover:bg-red-50
                        dark:hover:bg-red-950/40
                        transition
                      "
                    >
                      <LogOut size={15} className="shrink-0" />
                      <span>Logout</span>
                    </button>
                  </div>
                </div>,
                document.body,
              )}
          </div>
        </div>
      </header>

      {/* Notification Sidebar */}
      {notificationOpen && (
        <NotificationSidebar
          open={notificationOpen}
          onClose={() => setNotificationOpen(false)}
        />
      )}
    </>
  );
};

export default Header;
