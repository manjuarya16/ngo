import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
// import { Collapse } from 'react-bootstrap';

// helpers
import { findAllParent, findMenuItem } from "../helpers/menu";

// constants
import { MenuItemTypes } from "../constants/menu";
import { SimpleCollapse } from "../components/FrostUI";
import useAdminSidebarStore from "../store/adminSidebarStore";

interface SubMenus {
  item: MenuItemTypes;
  linkClassName?: string;
  subMenuClassNames?: string;
  activeMenuItems?: Array<string>;
  openMenuItems?: Array<string>;
  toggleMenu?: (item: any, status: boolean) => void;
  ensureParentsOpen?: (key: string) => void;
  className?: string;
  isChild?: boolean;
  level?: number;
}

const MenuItemWithChildren = ({
  item,
  linkClassName,
  subMenuClassNames,
  activeMenuItems,
  openMenuItems,
  toggleMenu,
  ensureParentsOpen,
  level = 1,
}: SubMenus) => {
  const open = openMenuItems ? openMenuItems.includes(item.key) : activeMenuItems!.includes(item.key);
  const isActive = activeMenuItems ? activeMenuItems.includes(item.key) : false;

  const toggleMenuItem = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const status = !open;
    if (toggleMenu) toggleMenu(item, status);
  };

  const isTopLevel = level === 1;

  return (
    <li className="menu-item">
      <button
        type="button"
        className={`group w-full flex items-center justify-between px-3 py-2 text-[13.5px] my-0.5 rounded-xl font-medium transition-all duration-150 ${
          isActive || open
            ? "text-primary dark:text-primary-300 font-semibold bg-primary/8 dark:bg-primary/15"
            : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-gray-100/70 dark:hover:bg-gray-800/60"
        } ${linkClassName || ""}`}
        aria-expanded={open}
        data-menu-key={item.key}
        title={item.label}
        onClick={(e) => toggleMenuItem(e)}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {item.icon ? (
            isTopLevel ? (
              <span
                className={`w-7 h-7 rounded-lg flex items-center justify-center text-base transition-colors shrink-0 ${
                  isActive
                    ? "bg-primary text-white shadow-2xs"
                    : "text-slate-500 group-hover:text-primary dark:text-slate-400 dark:group-hover:text-primary bg-gray-100/80 dark:bg-gray-800/80 group-hover:bg-primary/10"
                }`}
              >
                <i className={item.icon} />
              </span>
            ) : (
              <span
                className={`w-5 h-5 rounded-md flex items-center justify-center text-xs transition-colors shrink-0 ${
                  isActive
                    ? "bg-primary text-white"
                    : "text-slate-400 group-hover:text-primary bg-gray-100 dark:bg-gray-800"
                }`}
              >
                <i className={item.icon} />
              </span>
            )
          ) : (
            <span
              className={`w-1.5 h-1.5 rounded-full transition-all shrink-0 me-1 ${
                isActive ? "bg-primary scale-125" : "bg-gray-300 dark:bg-gray-600 group-hover:bg-gray-500"
              }`}
            />
          )}
          <span className="menu-text truncate text-left">{item.label}</span>
        </div>
        <span className="ms-1 shrink-0 text-gray-400 dark:text-gray-500 transition-transform duration-200 flex items-center">
          <i
            className={`mgc_down_line text-xs transition-transform duration-200 ${
              open ? "rotate-180 text-primary" : ""
            }`}
          />
        </span>
      </button>
      <SimpleCollapse open={open} as="ul" classNames={subMenuClassNames || "sub-menu"}>
        <div className={`border-l border-gray-200/80 dark:border-gray-700/80 ${isTopLevel ? "ml-4 pl-1.5" : "ml-2.5 pl-1"} my-0.5 space-y-0.5`}>
          {(item.children || []).map((child, idx) => {
            return (
              <React.Fragment key={idx}>
                {child.children ? (
                  <MenuItemWithChildren
                    item={child}
                    level={level + 1}
                    linkClassName={`menu-link ${
                      activeMenuItems!.includes(child.key) ? " active" : ""
                    }`}
                    activeMenuItems={activeMenuItems}
                    openMenuItems={openMenuItems}
                    subMenuClassNames="sub-menu"
                    toggleMenu={toggleMenu}
                    ensureParentsOpen={ensureParentsOpen}
                  />
                ) : (
                  <MenuItem
                    item={child}
                    level={level + 1}
                    className="menu-item"
                    isChild={true}
                    linkClassName={`menu-link ${activeMenuItems!.includes(child.key) ? " active" : ""}`}
                    ensureParentsOpen={ensureParentsOpen}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </SimpleCollapse>
    </li>
  );
};

const MenuItem = ({ item, linkClassName, isChild, level = 1, ensureParentsOpen }: SubMenus) => {
  return (
    <li className="menu-item">
      <MenuItemLink
        item={item}
        level={level}
        className={linkClassName}
        isChild={isChild}
        ensureParentsOpen={ensureParentsOpen}
      />
    </li>
  );
};

const MenuItemLink = ({ item, className, isChild, level = 1, ensureParentsOpen }: SubMenus) => {
  const navigate = useNavigate();
  const isActive = className?.includes("active");
  const isTopLevel = level === 1;

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    // If target is _blank, open in new tab/window and don't interfere
    if (item.target === "_blank") {
      window.open(item.url, "_blank");
      return;
    }

    e.preventDefault();
    if (ensureParentsOpen) ensureParentsOpen(item.key);
    useAdminSidebarStore.getState().markModuleViewed(item.key || item.url || "");
    navigate(item.url || "/");
  };

  return (
    <a
      href={item.url}
      target={item.target}
      title={item.label}
      className={`side-nav-link-ref group flex items-center gap-2.5 px-3 py-1.5 text-[13.5px] my-0.5 rounded-xl font-medium transition-all duration-150 ${
        isActive
          ? "text-primary dark:text-primary-300 font-semibold bg-primary/10 dark:bg-primary/15 shadow-2xs"
          : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-gray-100/70 dark:hover:bg-gray-800/60"
      } ${className || ""}`}
      onClick={handleClick}
      data-menu-key={item.key}
    >
      {item.icon ? (
        isTopLevel ? (
          <span
            className={`w-7 h-7 rounded-lg flex items-center justify-center text-base transition-colors shrink-0 ${
              isActive
                ? "bg-primary text-white shadow-2xs"
                : "text-slate-500 group-hover:text-primary dark:text-slate-400 dark:group-hover:text-primary bg-gray-100/80 dark:bg-gray-800/80 group-hover:bg-primary/10"
            }`}
          >
            <i className={item.icon} />
          </span>
        ) : (
          <span
            className={`w-5 h-5 rounded-md flex items-center justify-center text-xs transition-colors shrink-0 ${
              isActive
                ? "bg-primary text-white"
                : "text-slate-400 group-hover:text-primary bg-gray-100 dark:bg-gray-800"
            }`}
          >
            <i className={item.icon} />
          </span>
        )
      ) : isChild ? (
        <span
          className={`w-1.5 h-1.5 rounded-full transition-all shrink-0 me-1 ${
            isActive ? "bg-primary scale-125" : "bg-gray-300 dark:bg-gray-600 group-hover:bg-gray-500"
          }`}
        />
      ) : null}
      <span className={`menu-text ${level >= 3 ? "whitespace-normal line-clamp-2" : "truncate"} flex-1 text-left`}>
        {item.label}
      </span>
      {item.badge && item.badge.text !== undefined && item.badge.text !== 0 && item.badge.text !== "0" && (
        <span
          className={`inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-bold rounded-full text-white shadow-2xs shrink-0 ${
            item.badge.variant || "bg-primary"
          }`}
        >
          {item.badge.text}
        </span>
      )}
      {isActive && isTopLevel && !item.badge && (
        <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0"></span>
      )}
    </a>
  );
};

/**
 * Renders the application menu
 */
interface AppMenuProps {
  menuItems: MenuItemTypes[];
}

const AppMenu = ({ menuItems }: AppMenuProps) => {
  const location = useLocation();

  const menuRef = useRef(null);

  const [activeMenuItems, setActiveMenuItems] = useState<Array<string>>([]);
  const [openMenuItems, setOpenMenuItems] = useState<Array<string>>([]);
  const ignoreActiveMenuRef = useRef<boolean>(false);

  /**
   * toggle the menus
   */
  const toggleMenu = (menuItem: MenuItemTypes, show: boolean) => {
    console.debug("toggleMenu called", menuItem.key, show);
    // prevent activeMenu effect from immediately overriding our manual toggle
    ignoreActiveMenuRef.current = true;
    setTimeout(() => (ignoreActiveMenuRef.current = false), 400);
    if (show) {
      // Open this menu and close any other open menus (only one open at a time)
      const keys = [menuItem["key"], ...findAllParent(menuItems, menuItem)];
      setOpenMenuItems(keys);
      try {
        sessionStorage.setItem("openMenuItems", JSON.stringify(keys));
      } catch (e) {}
    } else {
      // User explicitly closed the parent: remove it from open keys
      setOpenMenuItems((prev) => prev.filter((k) => k !== menuItem.key));
      try {
        const stored = sessionStorage.getItem("openMenuItems");
        if (stored) {
          const arr = JSON.parse(stored) as string[];
          const updated = arr.filter((k) => k !== menuItem.key);
          sessionStorage.setItem("openMenuItems", JSON.stringify(updated));
        }
      } catch (e) {}
    }
  };

  const ensureParentsOpen = (key: string) => {
    const activeMt = findMenuItem(menuItems, key as any);
    if (!activeMt) return;
    const keysSet = new Set<string>();
    keysSet.add(activeMt.key);
    findAllParent(menuItems, activeMt).forEach((p) => keysSet.add(p));
    // prevent activeMenu from overriding immediately after navigation
    ignoreActiveMenuRef.current = true;
    setTimeout(() => (ignoreActiveMenuRef.current = false), 400);
    setActiveMenuItems(Array.from(keysSet));
    setOpenMenuItems(Array.from(keysSet));
    try {
      sessionStorage.setItem("openMenuItems", JSON.stringify(Array.from(keysSet)));
    } catch (e) {}
  };

  /**
   * activate the menuitems
   */
  const activeMenu = useCallback(() => {
    if (ignoreActiveMenuRef.current) return;
    const div = document.getElementById("main-side-menu");
    let matchingMenuItems: HTMLElement[] = [];

    if (div) {
      const items: any = div.getElementsByClassName("side-nav-link-ref");
      for (let i = 0; i < items.length; ++i) {
        let trimmedURL = location?.pathname?.replaceAll(
          process.env.PUBLIC_URL || "",
          "",
        );
        const url = items[i].pathname;
        if (trimmedURL === process.env.PUBLIC_URL + "/") {
          trimmedURL += "dashboard";
        }
        // match exact or prefix so routes like /management/users/edit/1 mark /management/users
        const itemUrl = url?.replaceAll(process.env.PUBLIC_URL, "");
        if (
          itemUrl &&
          (trimmedURL === itemUrl || trimmedURL.startsWith(itemUrl))
        ) {
          matchingMenuItems.push(items[i]);
        }
      }

      if (matchingMenuItems.length > 0) {
        // Prefer the most specific (longest) matching URL so child routes
        // like `/apps/stock-management/master` activate the child menu only.
        const getMatchPath = (el: any) => {
          const url = el.pathname || "";
          return (url || "").replaceAll(process.env.PUBLIC_URL || "", "");
        };
        let bestMatches = matchingMenuItems;
        // compute longest path length among matches
        const maxLen = Math.max(
          ...matchingMenuItems.map((m: any) => getMatchPath(m).length),
        );
        bestMatches = matchingMenuItems.filter(
          (m: any) => getMatchPath(m).length === maxLen,
        );

        const keysSet = new Set<string>();
        for (const matched of bestMatches) {
          const mid = matched.getAttribute("data-menu-key");
          const activeMt = findMenuItem(menuItems, mid as any);
          if (activeMt) {
            keysSet.add(activeMt["key"]);
            const parents = findAllParent(menuItems, activeMt);
            parents.forEach((p) => keysSet.add(p));
          }
        }

        console.debug("activeMenu keys", Array.from(keysSet));
        setActiveMenuItems(Array.from(keysSet));
        // also open parents for the current route
        setOpenMenuItems(Array.from(keysSet));

        // scroll to the first activated item
        setTimeout(function () {
          const activatedItem = matchingMenuItems[0];
          if (activatedItem != null) {
            const simplebarContent = document.querySelector(
              "#leftside-menu-container .simplebar-content-wrapper",
            );
            const offset = activatedItem!.offsetTop - 300;
            if (simplebarContent && offset > 100) {
              scrollTo(simplebarContent, offset, 600);
            }
          }
        }, 200);

        // scrollTo (Left Side Bar Active Menu)
        const easeInOutQuad = (t: number, b: number, c: number, d: number) => {
          t /= d / 2;
          if (t < 1) return (c / 2) * t * t + b;
          t--;
          return (-c / 2) * (t * (t - 2) - 1) + b;
        };

        const scrollTo = (element: any, to: any, duration: any) => {
          const start = element.scrollTop,
            change = to - start,
            increment = 20;
          let currentTime = 0;
          const animateScroll = function () {
            currentTime += increment;
            const val = easeInOutQuad(currentTime, start, change, duration);
            element.scrollTop = val;
            if (currentTime < duration) {
              setTimeout(animateScroll, increment);
            }
          };
          animateScroll();
        };
      }
    }
  }, [location, menuItems]);

  const lastVisitedPathRef = useRef<string>("");

  useEffect(() => {
    // Apply any previously manually-opened menu keys (short-lived)
    try {
      const stored = sessionStorage.getItem("openMenuItems");
      if (stored) {
        const arr = JSON.parse(stored);
        if (Array.isArray(arr) && arr.length) {
          setOpenMenuItems(arr);
          // prevent immediate override by activeMenu
          ignoreActiveMenuRef.current = true;
          setTimeout(() => (ignoreActiveMenuRef.current = false), 400);
          return;
        }
      }
    } catch (e) {}

    activeMenu();
  }, [activeMenu]);

  useEffect(() => {
    const currentPath = location?.pathname;
    if (currentPath && currentPath !== lastVisitedPathRef.current) {
      lastVisitedPathRef.current = currentPath;
      useAdminSidebarStore.getState().markModuleViewed(currentPath);
    }
  }, [location?.pathname]);

  return (
    <>
      <ul className="menu" ref={menuRef} id="main-side-menu">
        {(menuItems || []).map((item, idx) => {
          return (
            <React.Fragment key={idx}>
              {item.isTitle ? (
                <li className="menu-title px-4 pt-4 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 select-none">
                  {item.label}
                </li>
              ) : (
                <>
                              {item.children ? (
                                <MenuItemWithChildren
                                  item={item}
                                  toggleMenu={toggleMenu}
                                  ensureParentsOpen={ensureParentsOpen}
                                  subMenuClassNames="sub-menu"
                                  activeMenuItems={activeMenuItems}
                                  openMenuItems={openMenuItems}
                                  linkClassName={`menu-link ${activeMenuItems!.includes(item.key) ? "active" : ""}`}
                                />
                              ) : (
                    <MenuItem
                      item={item}
                      linkClassName={`menu-link ${activeMenuItems!.includes(item.key) ? "active" : ""}`}
                    />
                  )}
                </>
              )}
            </React.Fragment>
          );
        })}
      </ul>
    </>
  );
};

export default AppMenu;
