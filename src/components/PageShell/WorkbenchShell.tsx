import { FC, useState } from 'react';

import { libMessages } from '../../contexts/LanguageContext/libMessages';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useMessages } from '../../hooks/useLanguage';
import { Button } from '../Button';
import { Drawer } from '../Drawer';
import { Icon } from '../Icon';
import { InputSearch } from '../InputSearch';

import { NavRail, NavToggle, SideNav } from './AppNav';
import { countActiveFilters } from './filterRules';
import { AppliedFilters, FilterSections } from './FilterSections';
import { getButtonActions, getMenuItems } from './menuItems';
import { ActionButton, AppMark, PageMenu, PagePager, PageTabsRow, SortDropdown, ViewOptions, ViewToggle } from './PageParts';
import { PageShellProps } from './PageShell.types';
import { getHeadingText, getResultLabel, hasViewExtras } from './shellText';
import { useAppFrame } from './useAppFrame';
import { useCollapsedNav } from './useCollapsedNav';
import { useConfirmedActions } from './useConfirmedActions';
import { useIsOutOfView } from './useIsOutOfView';
import { useRememberedScroll } from './useRememberedScroll';
import { WorkbenchPhone } from './WorkbenchPhone';

/**
 * Workbench: a side column holds the app and the sections, then the page's filters and view options; a toolbar
 * above the list holds the title, search, sort and the actions. What every page shares keeps its place from page
 * to page: the sections sit right under the app, the toolbar keeps one height, and the app's status and menu end
 * it, with the page's actions joining to their left. Tablets move the sections to an icon rail and the filters
 * into a drawer; phones get a top bar, a filter sheet, a tab bar and a floating action. On desktop the side column
 * can be shrunk to the tablet's rail (sections as icons, filters in the drawer), and the choice is remembered. On
 * a long page, the main action floats in the corner once the toolbar holding it has scrolled out of view.
 */
export const WorkbenchShell: FC<PageShellProps> = props => {
    const { isMobile, isTablet } = useBreakpoint();
    const t = useMessages(libMessages);
    const frame = useAppFrame();
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const { primaryAction, actions, dialog } = useConfirmedActions(props.primaryAction, props.actions ?? []);
    const sideScroll = useRememberedScroll<HTMLElement>(`side:${frame?.app.name ?? ''}`);
    const collapsedNav = useCollapsedNav(frame?.app.name);
    // Once the toolbar has scrolled away, its main action follows as the phone's floating button.
    const [toolbarRef, isToolbarOutOfView] = useIsOutOfView<HTMLElement>();

    if (isMobile) return <WorkbenchPhone {...props} />;

    const {
        title,
        counts,
        search,
        sort,
        view,
        filters = [],
        values = {},
        onFilterChange = () => undefined,
        onClearFilters,
        pagination,
        tabs,
        aside,
        footer,
        children,
    } = props;
    const status = props.status ?? frame?.status;
    const heading = getHeadingText(props, t);
    const resultLabel = getResultLabel(props, t);
    const activeCount = countActiveFilters(filters, values);
    const hasFilters = filters.length > 0;
    const frameItems = frame?.menuItems ?? [];
    const nav = frame?.nav ?? [];
    // One section, no filters and no view options: the side column would hold only the logo, so the desktop skips it
    // and the logo starts the toolbar, as on tablets.
    const isSideEmpty = nav.length <= 1 && !hasFilters && !view;
    const isNavCollapsed = !isTablet && !isSideEmpty && collapsedNav.isCollapsed;
    // The sections as a rail and the filters in a drawer: always on tablets, on desktop when the user shrinks the side column.
    const isRail = isTablet || isNavCollapsed;
    // The drawer stands in for the side column, so it opens for the view options alone too (toggles, columns), not only for filters.
    const hasDrawer = hasFilters || (view !== undefined && hasViewExtras(view));
    const drawerTitle = hasFilters ? t.filters : t.pageView;

    const sections = <FilterSections filters={filters} values={values} context="panel" onFilterChange={onFilterChange} />;
    const badge = activeCount > 0 && <span className="page-shell__badge">{activeCount}</span>;

    return (
        <div
            className={[
                'page-shell',
                'page-shell--workbench',
                isTablet ? 'page-shell--tablet' : 'page-shell--desktop',
                primaryAction?.variant ? `page-shell--fab-${primaryAction.variant}` : '',
            ]
                .filter(Boolean)
                .join(' ')}
        >
            {!isRail && !isSideEmpty && (
                <aside className="page-shell__side" ref={sideScroll.ref} onScroll={sideScroll.onScroll}>
                    <div className="page-shell__side-top">
                        {frame && <AppMark app={frame.app} />}
                        <span className="page-shell__spacer" />
                        <NavToggle isCollapsed={false} onToggle={collapsedNav.toggle} />
                    </div>
                    {nav.length > 1 && <SideNav nav={nav} appName={frame?.app.name} options={frame?.navOptions} />}
                    {hasFilters && (
                        <div className="page-shell__side-group">
                            <div className="page-shell__side-head">
                                <span className="page-shell__group-title">{t.filters}</span>
                                {badge}
                                <span className="page-shell__spacer" />
                                {activeCount > 0 && onClearFilters && (
                                    <button type="button" className="page-shell__link" onClick={onClearFilters}>
                                        {t.pageClearAll}
                                    </button>
                                )}
                            </div>
                            {sections}
                        </div>
                    )}
                    {view && <ViewOptions view={view} />}
                </aside>
            )}

            {isTablet && nav.length > 1 && <NavRail app={frame?.app} nav={nav} />}
            {isNavCollapsed && <NavRail app={frame?.app} nav={nav.length > 1 ? nav : []} onExpand={collapsedNav.toggle} />}

            <div className="page-shell__main">
                <header className="page-shell__toolbar" ref={toolbarRef}>
                    {(isTablet || isSideEmpty) && frame && nav.length <= 1 && <AppMark app={frame.app} logoOnly />}
                    <div className="page-shell__titles">
                        <h1 className="page-shell__title">{title}</h1>
                        {/* The line is kept even when empty, so the toolbar is as tall on every page. */}
                        <p className="page-shell__heading">{heading || ' '}</p>
                    </div>
                    {/* Without a search box to take the width (or with it on its own row), the controls still sit at the right edge. */}
                    {(!search || isTablet) && <span className="page-shell__spacer" />}
                    {isTablet && primaryAction && <ActionButton action={primaryAction} />}
                    {isTablet && status}
                    {isTablet && <PageMenu items={getMenuItems(actions, frameItems, true)} />}
                    {isTablet && <span className="page-shell__break" />}
                    {/* On the controls row, not before the title, so the title starts at the same place on every page. */}
                    {isRail && hasDrawer && (
                        <Button icon="tune" variant="default" onClick={() => setIsDrawerOpen(true)}>
                            {drawerTitle}
                            {badge}
                        </Button>
                    )}
                    {search && (
                        <InputSearch
                            className="page-shell__search"
                            value={search.value}
                            placeholder={search.placeholder ?? t.search}
                            autoFocus={search.autoFocus}
                            onChange={search.onChange}
                        />
                    )}
                    {sort && <SortDropdown sort={sort} />}
                    {isRail && view && <ViewToggle view={view} />}
                    {!isTablet && getButtonActions(actions).map(action => <ActionButton key={action.id} action={action} />)}
                    {!isTablet && primaryAction && <ActionButton action={primaryAction} />}
                    {!isTablet && status}
                    {!isTablet && <PageMenu items={getMenuItems(actions, frameItems, false)} />}
                </header>

                <PageTabsRow tabs={tabs} />

                {/* One row for the list's state: applied filters on the left, the current page on the right. Empty, it hides. */}
                <div className="page-shell__status">
                    <AppliedFilters filters={filters} values={values} onFilterChange={onFilterChange} onClearFilters={onClearFilters} />
                    <PagePager pagination={pagination} />
                </div>

                <div className="page-shell__content">{children}</div>

                {/* Tablets have no room for a third column, so the panel follows the content. */}
                {isTablet && aside && <div className="page-shell__aside page-shell__aside--stacked">{aside}</div>}

                {footer && <div className="page-shell__footer">{footer}</div>}
            </div>

            {!isTablet && aside && <aside className="page-shell__aside page-shell__aside--docked">{aside}</aside>}

            {primaryAction && isToolbarOutOfView && (
                <button type="button" className="page-shell__fab" disabled={primaryAction.disabled} onClick={primaryAction.onClick}>
                    <Icon name={primaryAction.icon ?? 'plus'} size="lg" />
                </button>
            )}

            {isRail && hasDrawer && (
                <Drawer
                    isOpen={isDrawerOpen}
                    onClose={() => setIsDrawerOpen(false)}
                    position="left"
                    title={drawerTitle}
                    footer={
                        <div className="page-shell__drawer-footer">
                            {activeCount > 0 && onClearFilters && (
                                <Button variant="default" onClick={onClearFilters}>
                                    {t.pageClearAll}
                                </Button>
                            )}
                            {counts && (
                                <Button variant="info" fullWidth onClick={() => setIsDrawerOpen(false)}>
                                    {resultLabel(counts.shown)}
                                </Button>
                            )}
                        </div>
                    }
                >
                    <div className="page-shell__drawer-body">
                        {sections}
                        {/* The drawer stands in for the side column, so it carries the other view options too; the mode toggle stays in the toolbar. */}
                        {view && hasViewExtras(view) && <ViewOptions view={view} showToggle={false} />}
                    </div>
                </Drawer>
            )}
            {dialog}
        </div>
    );
};
