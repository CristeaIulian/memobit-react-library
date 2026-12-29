// Export components
export { Accordion, type AccordionItemData, type AccordionProps } from './components/Accordion';
export { AlertDialog } from './components/AlertDialog';
export { AnalogClock, type AnalogClockMode, type AnalogClockProps, type TimeValue } from './components/AnalogClock';
export { AngleSlider, type AngleSliderProps, type AngleSliderVariant } from './components/AngleSlider';
export { AppHeader, type AppHeaderProps } from './components/AppHeader';
export { AvatarInitials } from './components/AvatarInitials';
export { Badge, type BadgeProps, type BadgeVariant } from './components/Badge';
export { Banner, type BannerProps, type BannerVariant } from './components/Banner';
export { Blockquote, type BlockquoteAppearance, type BlockquoteProps, type BlockquoteSize, type BlockquoteVariant } from './components/Blockquote';
export {
    ADULT_RANGES,
    BMI,
    type BMIBand,
    type BMILabelKey,
    type BMIMarker,
    type BMIRange,
    calculateBMI,
    getBandColor,
    getIndicatorColor,
    getIndicatorPosition,
    getPediatricRanges,
    getRangeLabel,
    PEDIATRIC_THRESHOLDS,
} from './components/BMI';
export { BoldText } from './components/BoldText';
export { Breadcrumb, type BreadcrumbItem } from './components/Breadcrumb';
export { type BulkAction, BulkActionBar, type BulkActionBarProgress, type BulkActionBarProps } from './components/BulkActionBar';
export { Button, type ButtonVariant } from './components/Button';
export { Calendar, type CalendarDateRange, type CalendarMode, type CalendarProps } from './components/Calendar';
export { CalendarHeatmap, type CalendarHeatmapDataPoint, type CalendarHeatmapProps } from './components/CalendarHeatmap';
export { Card, type CardVariant } from './components/Card';
export { CardPile, type CardPileProps } from './components/CardPile';
export { Checkbox } from './components/Checkbox';
export { Chip, type ChipProps, type ChipSize, type ChipVariant } from './components/Chip';
export { CollapsibleSection } from './components/CollapsibleSection';
export { ColorPicker, type ColorPickerProps } from './components/ColorPicker';
export { type CommandItem, CommandPalette, type CommandPaletteProps } from './components/CommandPalette';
export { Confetti, type ConfettiHandle } from './components/Confetti';
export { ConfirmDialog } from './components/ConfirmDialog';
export { ConfirmPopover, type ConfirmPopoverButton, type ConfirmPopoverProps } from './components/ConfirmPopover';
export { ContextMenu } from './components/ContextMenu';
export { type ContextToastAction, ToastContainer, type ToastContainerPosition, ToastProvider, type ToastType, useToast } from './components/ContextToast';
export { ControlPanelProvider, useControlPanel, useControlPanelContext } from './components/ControlPanel';
export {
    ControlPanel,
    type ControlPanelAction,
    type ControlPanelClearFiltersEvent,
    type ControlPanelFilter,
    type ControlPanelFilterChangeEvent,
    type ControlPanelFilterOption,
    type ControlPanelFilterType,
    type ControlPanelFilterValue,
    type ControlPanelGroupByConfig,
    type ControlPanelHeader,
    type ControlPanelNavItem,
    type ControlPanelNavItemBadge,
    type ControlPanelOption,
    type ControlPanelOptionChangeEvent,
    type ControlPanelOptionGroup,
    type ControlPanelOptionItem,
    type ControlPanelProps,
    type ControlPanelViewMode,
    type ControlPanelViewToggleConfig,
    type ControlPanelViewToggleOption,
    type ControlPanelVisibleColumnsConfig,
} from './components/ControlPanel';
export { CopyButton, type CopyButtonProps, type CopyButtonStatus } from './components/CopyButton';
export { CountryWithFlag } from './components/CountryWithFlag';
export {
    DataView,
    type DataViewCardConfig,
    type DataViewColumn,
    type DataViewColumnSelectorConfig,
    type DataViewColumnSelectorOption,
    type DataViewDisplayMode,
    type DataViewEmptyConfig,
    type DataViewGroup,
    type DataViewGroupConfig,
    type DataViewGroupKey,
    type DataViewMiniSortConfig,
    type DataViewMiniSortItem,
    type DataViewProps,
    type DataViewTimelineConfig,
    type SortDirection,
} from './components/DataView';
export { DatePicker, type DatePickerProps } from './components/DatePicker';
export { DateRangePicker, type DateRangePickerProps, type DateRangePreset } from './components/DateRangePicker';
export { DayAgenda, type DayAgendaProps } from './components/DayAgenda';
export { DiffViewer } from './components/DiffViewer';
export { DirectionPad, type DirectionPadDirection, type DirectionPadProps, type DirectionPadSize } from './components/DirectionPad';
export { Drawer, type DrawerHeaderAction, type DrawerPosition, type DrawerProps } from './components/Drawer';
export { Dropdown, type DropdownOption, type DropdownSelectedCountDisplay } from './components/Dropdown';
export { EmojiPicker, type EmojiPickerProps } from './components/EmojiPicker';
export { EmptyState, type EmptyStateProps } from './components/EmptyState';
export { ErrorBoundary, type ErrorBoundaryProps } from './components/ErrorBoundary';
export {
    type CalendarActiveHours,
    type CalendarDayBucket,
    type CalendarEvent,
    type CalendarEventVariant,
    EventCalendar,
    type EventCalendarProps,
    type EventCalendarView,
} from './components/EventCalendar';
export { FileDropzone, type FileDropzoneProps } from './components/FileDropzone';
export { Flag } from './components/Flag';
export { FloatButton } from './components/FloatButton';
export {
    FloatingWindow,
    type FloatingWindowPosition,
    type FloatingWindowProps,
    type FloatingWindowResizeDirection,
    type FloatingWindowSize,
} from './components/FloatingWindow';
export { type FolderBrowserEntry, type FolderBrowserListing, FolderBrowserModal, type FolderBrowserModalProps } from './components/FolderBrowserModal';
export { Col, type ColProps, type ColSpan, Grid, type GridAlign, type GridColumns, type GridGap, type GridJustify, type GridProps } from './components/Grid';
export { AnimatedIcon, ColoredIcon, Icon, type IconSize, type IconVariant } from './components/Icon';
export { IconPicker, type IconPickerProps } from './components/IconPicker';
export { ImageCropper, type ImageCropperProps } from './components/ImageCropper';
export { InfiniteScroll, type ScrollInfo } from './components/InfiniteScroll';
export { InputDate } from './components/InputDate';
export { InputEmail, type InputEmailProps, validateEmail } from './components/InputEmail';
export { InputFile } from './components/InputFile';
export { InputMask, type InputMaskHandle, InputMaskPresets } from './components/InputMask';
export { InputNumber } from './components/InputNumber';
export { InputPassword } from './components/InputPassword';
export { InputPhone } from './components/InputPhone';
export { InputPIN, type InputPINProps, type InputPINType } from './components/InputPIN';
export { InputSearch, type InputSearchProps } from './components/InputSearch';
export { InputText } from './components/InputText';
export { InputTextarea } from './components/InputTextarea';
export { InputTime } from './components/InputTime';
export { InputUrl } from './components/InputUrl';
export { type JourneyStep, JourneyWizard, type JourneyWizardPresentation, type JourneyWizardProps } from './components/JourneyWizard';
export { List } from './components/List';
export { Loading } from './components/Loading';
export { MenuBar, type MenuBarEntry, type MenuBarMenu, type MenuBarProps } from './components/MenuBar';
export { MenuHamburger, type MenuHamburgerItem } from './components/MenuHamburger';
export { Minimap, type MinimapBand, type MinimapProps } from './components/Minimap';
export { MiniSort, type MiniSortAlign, type MiniSortDirection, type MiniSortItem, type MiniSortProps } from './components/MiniSort';
export {
    MiniStatsCard,
    type MiniStatsCardAlign,
    type MiniStatsCardLabelPosition,
    type MiniStatsCardProps,
    type MiniStatsCardTrendVariant,
    type MiniStatsCardVariant,
} from './components/MiniStatsCard';
export { Modal } from './components/Modal';
export { NavBar, type NavBarItem } from './components/NavBar';
export { NotificationPanel, type NotificationPanelItem } from './components/NotificationPanel';
export {
    AppFrame,
    type AppFrameProps,
    type AppFrameTheme,
    type AppIdentity,
    applyLiveCounts,
    type AppNavItem,
    type AppNavOptions,
    asFilterDateRange,
    asFilterKey,
    asFilterKeys,
    asFilterRange,
    asFilterText,
    type BuiltInViewMode,
    countActiveFilters,
    type DateFilterSpec,
    type DateRangeFilterSpec,
    defaultFilterValue,
    type FilterContext,
    type FilterControl,
    FilterField,
    type FilterFieldProps,
    type FilterKind,
    type FilterMode,
    type FilterOption,
    type FilterPredicate,
    type FilterPredicates,
    type FilterPriority,
    type FilterSpec,
    type FilterValue,
    getStaleFilterChanges,
    isFilterActive,
    type MultiFilterSpec,
    type PageAction,
    type PageActionConfirm,
    type PageColumns,
    type PageCounts,
    type PageFilterValues,
    type PageGroupBy,
    type PageNoun,
    type PagePagination,
    type PageSearch,
    PageShell,
    type PageShellLayout,
    type PageShellProps,
    type PageSort,
    type PageSortDirection,
    type PageSortField,
    type PageSortValue,
    type PageTab,
    type PageTabs,
    type PageView,
    type PageViewMode,
    type PageViewSlider,
    type PageViewToggle,
    type PagingState,
    type RangeFilterSpec,
    type RatingFilterSpec,
    type SingleFilterSpec,
    type StaleFilterChange,
    type TextFilterSpec,
    type TextFilterValue,
    type ToggleFilterSpec,
    useAppFrame,
    usePaging,
    usePruneStaleFilters,
} from './components/PageShell';
export { Pagination } from './components/Pagination';
export {
    PieChart,
    type PieChartDataPoint,
    type PieChartProps,
    type PieChartSize,
    type PieChartValuePosition,
    type PieChartVariant,
} from './components/PieChart';
export { Popover, usePopover } from './components/Popover';
export {
    ProgressBar,
    type ProgressBarLabelAlign,
    type ProgressBarLabelPosition,
    type ProgressBarOrientation,
    type ProgressBarProps,
    type ProgressBarRange,
    type ProgressBarState,
} from './components/ProgressBar';
export { ProgressRing, type ProgressRingProps, type ProgressRingSegment, type ProgressRingSize, type ProgressRingState } from './components/ProgressRing';
export { QuantitySelector, type QuantitySelectorProps } from './components/QuantitySelector';
export { QuickAdd } from './components/QuickAdd';
export { QuickNumberUpdate } from './components/QuickNumberUpdate';
export { QuickOptionUpdate } from './components/QuickOptionUpdate';
export { Radio, type RadioProps } from './components/Radio';
export { RangeSlider, type RangeSliderProps, type RangeSliderValue, type RangeSliderVariant } from './components/RangeSlider';
export { Rating, type RatingFilled, type RatingIconType, type RatingVariant } from './components/Rating';
export { RichTextEditor } from './components/RichTextEditor';
export {
    RollingNumber,
    type RollingNumberDirection,
    type RollingNumberProps,
    type RollingNumberSize,
    type RollingNumberVariant,
} from './components/RollingNumber';
export { ScrollToTop } from './components/ScrollToTop';
export { Separator, type SeparatorAlign, type SeparatorOrientation, type SeparatorProps, type SeparatorStyle } from './components/Separator';
export { Sidebar, type SidebarItem, type SidebarProps, SidebarProvider, type SidebarSection, useSidebar } from './components/Sidebar';
export { SignalStrength } from './components/SignalStrength';
export { Skeleton, type SkeletonAnimation, type SkeletonProps, type SkeletonVariant } from './components/Skeleton';
export { Slider } from './components/Slider';
export { SplitPanel } from './components/SplitPanel';
export { Splitter, type SplitterOrientation, type SplitterPane, type SplitterProps } from './components/Splitter';
export {
    StackedBar,
    type StackedBarOrientation,
    type StackedBarProps,
    type StackedBarSegment,
    type StackedBarSegmentPattern,
    type StackedBarSegmentState,
} from './components/StackedBar';
export { Stats, type StatsAlign, type StatsItem, type StatsProps, type StatsSize } from './components/Stats';
export { StickyBar, type StickyBarAlign, type StickyBarPosition, type StickyBarProps } from './components/StickyBar';
export { SuggestionsList, type SuggestionsListElement } from './components/SuggestionsList';
export {
    getDefaultThemeForApp,
    getThemeConfig,
    type Theme,
    THEME_CONFIGS,
    type ThemeConfig,
    ThemeContext,
    type ThemeEffects,
    ThemeProvider,
    type ThemeProviderProps,
    type ThemeSaveValue,
    ThemeSettings,
    type ThemeSettingsProps,
    useTheme,
} from './components/ThemeSettings';
export { Timeline, type TimelineItem, type TimelineOrientation, type TimelineSize } from './components/Timeline';
export {
    calculateTimelineMarkers,
    TimelineMarkerDot,
    type TimelineMarkerInfo,
    TimelineMarkers,
    type TimelineMarkersItem,
    TimelineMobileSeparator,
} from './components/TimelineMarkers';
export { TimePicker, type TimePickerProps } from './components/TimePicker';
export { TipsOfTheDay } from './components/TipsOfTheDay';
export { Toast, type ToastAction, type ToastDetails, type ToastPosition } from './components/Toast';
export { ToggleButtons } from './components/ToggleButtons';
export { ToggleSwitch, type ToggleSwitchProps, type ToggleSwitchVariant } from './components/ToggleSwitch';
export {
    Toolbar,
    type ToolbarControlPanelToggleConfig,
    type ToolbarHeadingConfig,
    type ToolbarNotificationsConfig,
    type ToolbarProps,
    type ToolbarSearchConfig,
    type ToolbarSortConfig,
    type ToolbarSortConfigWithFields,
    type ToolbarSortConfigWithOptions,
    type ToolbarSortField,
    type ToolbarSortValue,
} from './components/Toolbar';
export { ToolButton, type ToolButtonProps } from './components/ToolButton';
export { ToolPalette, type ToolPaletteItem, type ToolPaletteProps } from './components/ToolPalette';
export { Tooltip, type TooltipPosition } from './components/Tooltip';
export { TourHud, type TourHudProps } from './components/TourHud';
export { Transition, type TransitionProps, type TransitionStatus, type TransitionTag, type TransitionType } from './components/Transition';
export { Tree, type TreeNode } from './components/Tree';
export { VirtualList, type VirtualListProps } from './components/VirtualList';
export { WHtR } from './components/WHtR';

// Export Auth components
export { ChangePasswordModal } from './components/Auth/ChangePasswordModal';
export { Login as AuthLogin } from './components/Auth/Login';
export { WatchLinkModal } from './components/Auth/WatchLinkModal';

// Export Auth context
export { AuthContext, AuthProvider } from './contexts/AuthContext';

// Export Language context
export { type Language, LanguageContext, type LanguageContextValue, LanguageProvider, type Localized } from './contexts/LanguageContext';

// Export Auth types
export type { AuthConfig, AuthContextValue, LoginCredentials, LoginOutcome, LoginResponse, MfaMethod, User, VerifyResponse } from './types/auth.types';

// Export hooks
export { useAccountMenu, type UseAccountMenuOptions, type UseAccountMenuReturn } from './hooks/useAccountMenu';
export { type AppPersistenceDefaults, useAppPersistence, type UseAppPersistenceReturn } from './hooks/useAppPersistence';
export { useAuth } from './hooks/useAuth';
export { useBodyScrollLock } from './hooks/useBodyScrollLock';
export { type Breakpoint, breakpoints, useBreakpoint } from './hooks/useBreakpoint';
export { useComponentEffect } from './hooks/useComponentEffect';
export { useExitAnimation } from './hooks/useExitAnimation';
export { type AppFullscreenOptions } from './hooks/useFullscreenMenuItem';
export { useLanguage, useLanguageMenuItem, useMessages } from './hooks/useLanguage';
export {
    LIST_MOTION_KEY_ATTRIBUTE,
    type ListMotionKey,
    useHighlight,
    type UseHighlightReturn,
    useListMotion,
    type UseListMotionOptions,
    type UseListMotionReturn,
} from './hooks/useListMotion';
export { type SwipeHandlers, useSwipe, type UseSwipeOptions } from './hooks/useSwipe';

// Export helpers
export { AppPersistenceStorage } from './helpers/AppPersistenceStorage';
export {
    type BudgetConfig,
    type BudgetStatus,
    type CaloriesLeft,
    type CaloriesLeftInput,
    foodPeriodHours,
    getBudgetStatus,
    getCaloriesBudgetConfig,
    getCaloriesLeft,
    getDayCaloriesLeft,
    getFoodPeriodOfDay,
    getMealCalorieTargets,
    getNutrientBudget,
    type MealPeriod,
    mealPeriods,
    type NutrientBudget,
} from './helpers/CalorieBudget';
export { chartColors, chartTooltipStyle } from './helpers/Charts';
export {
    addDays,
    addMonths,
    APP_DATE_FORMAT,
    APP_DATE_TIME_FORMAT,
    formatAppDate,
    formatAppDateTime,
    formatDate,
    formatDateLocale,
    formatDuration,
    formatRelativeDuration,
    formatRelativeTime,
    formatSecondsToMediaTime,
    getDaysInMonth,
    getIsoWeek,
    getMonthMatrix,
    getTodayDateString,
    isAfter,
    isBefore,
    isDateInRange,
    isSameDay,
    isToday,
    isWeekend,
} from './helpers/Datetime';
export {
    type FilterIdGetter,
    type FilterKeyGetter,
    type FilterKeyLookup,
    type FilterLookup,
    getFilterOptions,
    getKeyFilterOptions,
    getMatchableFilterIds,
    getMatchableFilterKeys,
    matchesIdFilter,
    matchesKeyFilter,
    UNALLOCATED_FILTER_ID,
    UNALLOCATED_FILTER_KEY,
    UNALLOCATED_FILTER_LABEL,
} from './helpers/FilterOptions';
export { formatBigNumber, formatBytes, formatMoney } from './helpers/Format';
export { highlightText } from './helpers/Highlight';
export { ensureHtml, htmlToMarkdown, htmlToPlainText, splitHtmlIntoSteps } from './helpers/HtmlContent';
export {
    type ApiClient,
    type ApiClientConfig,
    ApiError,
    buildRequestHeaders,
    createApiClient,
    CSRF_HEADER,
    getCsrfToken,
    HttpMethod,
    HttpStatus,
    isClientErrorStatus,
    isServerErrorStatus,
    isSuccessStatus,
    logUnexpectedError,
    readErrorMessage,
} from './helpers/Http';
export {
    cropImage,
    type CropRegion,
    encodeCanvas,
    type EncodedImage,
    type EncodeImageOptions,
    FULL_IMAGE,
    type ImageRotation,
    loadImageElement,
    renderImageRegion,
    rotatedSize,
} from './helpers/ImageCrop';
export { createImagePaths, DATA_FILES_PATH, type ImagePaths } from './helpers/Images';
export { roCount } from './helpers/Language';
export { type LogicalOperator, matchStringsByLogicalOperator } from './helpers/LogicalOperators';
export { clamp, format2Digits, getPercent, getPercentsOf2Numbers } from './helpers/Numbers';
export { getResultsCount } from './helpers/Pagination';
export { foldDiacritics, fuzzyMatch, matchesSearch } from './helpers/Search';
export { shortenText, slugify, truncateText } from './helpers/Strings';
export { extractDomainFromUrl, stripQueryString, stripTrackingParams } from './helpers/Urls';
export { initVersionInfo } from './helpers/VersionInfo';
export { validateVin, type VinValidationResult } from './validators/Vin';
export { LIB_BUILD_DATE, LIB_BUILD_ID, LIB_BUILD_NUMBER, LIB_COMMIT, LIB_VERSION } from './version';
