# Canvas Lens Architecture Diagram

The following Mermaid diagram captures the top-level React composition, feature modules, and Supabase touch points across the Canvas Lens application.

```mermaid
flowchart TD
  subgraph Entry_and_Theming
    main["main.tsx\nReact DOM entry"] --> dsp["DesignSystemProvider\nfeatures/design-system/DesignSystemProvider"]
    dsp -->|loads & saves tokens| supaTokens[("Supabase\ndesign_tokens table")]
    dsp --> app["App.tsx\nRouting shell"]
  end

  app --> query["QueryClientProvider\n@tanstack/react-query"]
  query --> router["BrowserRouter + Routes\nApp.tsx"]

  router --> Landing["Landing.tsx\nPublic marketing page"]
  Landing --> supaSession["supabase.auth.getSession\nredirect to /home"]

  router --> Auth["Auth.tsx\nSign in / Sign up"]
  Auth --> supaAuth["supabase.auth\nemail & password flows"]

  subgraph Dashboard_Route_Cluster
    router --> Index["Index.tsx\nTechnology overview"]
    router --> Dashboard["Dashboard.tsx\nUser welcome"]
    router --> ReportsPage["Reports.tsx"]
    router --> PartnersPage["Partners.tsx"]
    router --> SettingsPage["Settings.tsx"]
    router --> AdminUsersPage["AdminUsers.tsx"]
    router --> AdminDesignSystemPage["AdminDesignSystem.tsx"]
    router --> AdminDesignerPage["AdminDesigner.tsx"]
    router --> AdminAdsPage["AdminAdvertisements.tsx"]
    router --> AdminAnalyticsPage["AdminAnalytics.tsx"]
  end

  subgraph Layout_and_Navigation
    layout["DashboardLayout.tsx"]
    sidebarProvider["SidebarProvider"]
    sidebar["AppSidebar.tsx"]
    layout --> sidebarProvider
    layout --> sidebar
    sidebar --> supaRole["supabase.auth + has_role RPC"]
  end

  Index --> layout
  Dashboard --> layout
  ReportsPage --> layout
  PartnersPage --> layout
  SettingsPage --> layout
  AdminUsersPage --> layout
  AdminDesignSystemPage --> layout
  AdminDesignerPage --> layout
  AdminAdsPage --> layout
  AdminAnalyticsPage --> layout

  subgraph Reports_Feature
    ReportsPage --> reportsTable["ReportsTable.tsx"]
    reportsTable --> useReports["useReports hook"]
    useReports --> supaReport[("Supabase report table")]
  end

  subgraph Partners_Feature
    PartnersPage --> partnersGrid["PartnersGrid.tsx"]
    partnersGrid --> usePartners["usePartners hook"]
    usePartners --> supaPartner[("Supabase partner table")]
  end

  subgraph Admin_Advertisements
    AdminAdsPage --> adsTable["AdvertisementsTable.tsx"]
    adsTable --> adsHooks["useAdvertisements / useUpdateAdvertisementStatus"]
    adsHooks --> supaAds[("Supabase advertisements table")]
  end

  subgraph Admin_Analytics
    AdminAnalyticsPage --> analyticsDashboard["AnalyticsDashboard.tsx"]
    analyticsDashboard --> useAnalyticsEvents["useAnalyticsEvents hook"]
    useAnalyticsEvents --> supaAnalytics[("Supabase analytics_event table")]
  end

  subgraph Design_System_Admin
    AdminDesignSystemPage --> useDesignSystem["useDesignSystem context"]
    useDesignSystem --> dsp
  end

  subgraph Shared_Utilities
    layout --> supaSession
    sidebar --> supaSession
    reportsTable --> uiComponents["Shared UI components\n(Buttons, Tables, Cards, etc.)"]
    partnersGrid --> uiComponents
    adsTable --> uiComponents
    analyticsDashboard --> uiComponents
    Auth --> uiComponents
  end
```

