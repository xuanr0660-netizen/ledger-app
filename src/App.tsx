import React, { useCallback, useEffect, useRef, useState } from 'react';
import './lib/web-alert';
import { installWebStyleFixes } from './lib/web-style';
import { ActivityIndicator, Modal, Platform, Text, useColorScheme, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemeProvider, useTheme } from './theme-context';
import { StoreProvider, useStore } from './store/db';
import { FilterProvider } from './store/filter';
import { Route } from './nav';
import { Tx } from './types';
import { Press } from './components/ui';
import { ChartIcon, ListIcon, SlidersIcon } from './components/TabIcons';
import { FadeSlide } from './components/Transition';
import ListScreen from './screens/ListScreen';
import SearchScreen from './screens/SearchScreen';
import StatsScreen from './screens/StatsScreen';
import SettingsScreen from './screens/SettingsScreen';
import EntryScreen from './screens/EntryScreen';
import TransferScreen from './screens/TransferScreen';
import DebtsScreen from './screens/DebtsScreen';
import LockScreen from './screens/LockScreen';
import CalendarScreen from './screens/CalendarScreen';
import { ImportScreen } from './screens/ImportScreen';
import {
  AccountsScreen,
  BooksScreen,
  BudgetScreen,
  CategoriesScreen,
  DataScreen,
  RecurringScreen,
} from './screens/manage';

type Tab = 'list' | 'stats' | 'settings';

/* ------------------------------- Splash ------------------------------- */

function Splash() {
  const t = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: 56 }}>📒</Text>
      <Text style={{ color: t.text, fontSize: 20, fontWeight: '700', marginTop: 12 }}>记一笔</Text>
      <ActivityIndicator color={t.primary} style={{ marginTop: 24 }} />
    </View>
  );
}

/* ------------------------------- Tab bar ------------------------------ */

function TabItem({
  icon,
  label,
  active,
  onPress,
}: {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  return (
    <Press onPress={onPress} style={{ flex: 1, alignItems: 'center', paddingVertical: 7 }}>
      {icon}
      <Text
        style={{
          fontSize: 10,
          marginTop: 3,
          fontWeight: active ? '600' : '500',
          color: active ? t.primary : t.textMuted,
        }}
      >
        {label}
      </Text>
    </Press>
  );
}

function TabBar({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: t.card,
        borderTopWidth: StyleSheetHairline,
        borderTopColor: t.border,
        paddingBottom: Math.max(insets.bottom, 8),
        paddingTop: 4,
      }}
    >
      <TabItem
        icon={<ListIcon color={tab === 'list' ? t.primary : t.textMuted} />}
        label="明细"
        active={tab === 'list'}
        onPress={() => onChange('list')}
      />
      <TabItem
        icon={<ChartIcon color={tab === 'stats' ? t.primary : t.textMuted} />}
        label="统计"
        active={tab === 'stats'}
        onPress={() => onChange('stats')}
      />
      <TabItem
        icon={<SlidersIcon color={tab === 'settings' ? t.primary : t.textMuted} />}
        label="设置"
        active={tab === 'settings'}
        onPress={() => onChange('settings')}
      />
    </View>
  );
}

const StyleSheetHairline = Platform.OS === 'web' ? 1 : 0.5;

/* -------------------------------- Root -------------------------------- */

function Root() {
  const t = useTheme();
  const { ready, db } = useStore();
  const insets = useSafeAreaInsets();
  const scheme = useColorScheme();
  const [tab, setTab] = useState<Tab>('list');
  const [entry, setEntry] = useState<{ editing: Tx | null } | null>(null);
  const [route, setRoute] = useState<Route | null>(null);
  const [locked, setLocked] = useState(false);
  const bootChecked = useRef(false);

  // 只在冷启动时检查一次应用锁；运行中打开开关不强制锁屏
  useEffect(() => {
    if (!ready || bootChecked.current) return;
    bootChecked.current = true;
    const { lockEnabled, lockPin } = db.settings;
    if (lockEnabled && lockPin && /^\d{4}$/.test(lockPin)) setLocked(true);
  }, [ready, db.settings]);

  const openEntry = useCallback((editing: Tx | null) => setEntry({ editing }), []);
  const closeEntry = useCallback(() => setEntry(null), []);

  if (!ready) return <Splash />;
  if (locked) return <LockScreen onUnlock={() => setLocked(false)} />;

  const manageScreen = () => {
    switch (route) {
      case 'books':
        return <BooksScreen onBack={() => setRoute(null)} />;
      case 'categories':
        return <CategoriesScreen onBack={() => setRoute(null)} />;
      case 'accounts':
        return <AccountsScreen onBack={() => setRoute(null)} />;
      case 'recurring':
        return <RecurringScreen onBack={() => setRoute(null)} />;
      case 'budget':
        return <BudgetScreen onBack={() => setRoute(null)} />;
      case 'data':
        return <DataScreen onBack={() => setRoute(null)} onNavigate={setRoute} />;
      case 'import':
        return <ImportScreen onBack={() => setRoute(null)} />;
      case 'transfer':
        return <TransferScreen onBack={() => setRoute(null)} />;
      case 'debts':
        return <DebtsScreen onBack={() => setRoute(null)} />;
      case 'calendar':
        return (
          <CalendarScreen
            onBack={() => setRoute(null)}
            onPressTx={(tx) => {
              setRoute(null);
              openEntry(tx);
            }}
          />
        );
      case 'search':
        return (
          <SearchScreen
            onBack={() => setRoute(null)}
            onEdit={(tx) => {
              setRoute(null);
              openEntry(tx);
            }}
          />
        );
      default:
        return null;
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />

      <View style={{ flex: 1 }}>
        <FadeSlide trigger={tab}>
          {tab === 'list' && (
            <ListScreen
              onAdd={() => openEntry(null)}
              onEdit={(tx) => openEntry(tx)}
              onSearch={() => setRoute('search')}
            />
          )}
          {tab === 'stats' && <StatsScreen />}
          {tab === 'settings' && <SettingsScreen onNavigate={setRoute} />}
        </FadeSlide>
      </View>

      <TabBar tab={tab} onChange={setTab} />

      {/* 记一笔 / 编辑 */}
      <Modal
        visible={entry !== null}
        animationType="slide"
        onRequestClose={closeEntry}
        presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : 'fullScreen'}
        statusBarTranslucent
      >
        {entry ? (
          <WebFrame>
            <View style={{ flex: 1, paddingTop: Platform.OS === 'android' ? insets.top : 0 }}>
              <EntryScreen editing={entry.editing} onClose={closeEntry} />
            </View>
          </WebFrame>
        ) : null}
      </Modal>

      {/* 二级页 */}
      <Modal
        visible={route !== null}
        animationType="slide"
        onRequestClose={() => setRoute(null)}
        presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : 'fullScreen'}
        statusBarTranslucent
      >
        {route ? (
          <WebFrame>
            <View style={{ flex: 1, paddingTop: Platform.OS === 'android' ? insets.top : 0 }}>
              {manageScreen()}
            </View>
          </WebFrame>
        ) : null}
      </Modal>
    </View>
  );
}

/* ------------------------------ Web frame ----------------------------- */

function WebFrame({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  if (Platform.OS !== 'web') return <>{children}</>;
  return (
    <View style={{ flex: 1, backgroundColor: '#DCE0E8', alignItems: 'center' }}>
      <View
        style={{
          flex: 1,
          width: '100%',
          maxWidth: 460,
          backgroundColor: t.bg,
          shadowColor: '#000',
          shadowOpacity: 0.12,
          shadowRadius: 30,
          shadowOffset: { width: 0, height: 8 },
        }}
      >
        {children}
      </View>
    </View>
  );
}

/* -------------------------------- App --------------------------------- */

export default function App() {
  installWebStyleFixes();
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <StoreProvider>
          <FilterProvider>
            <WebFrame>
              <Root />
            </WebFrame>
          </FilterProvider>
        </StoreProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
