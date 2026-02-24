/**
 * Settings Page - User settings and preferences
 */

import { Settings as SettingsIcon } from 'lucide-react';
import Layout from '../components/layout/Layout';
import { TwoFactorSection, AccountSection, PreferencesSection } from '../components/Settings';

export default function SettingsPage() {
    return (
        <Layout>
            <div className="max-w-4xl mx-auto p-8">
                {/* Header */}
                <div className="mb-8">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-gradient-to-br from-gray-700 to-gray-900 rounded-lg">
                            <SettingsIcon className="w-6 h-6 text-white" />
                        </div>
                        <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
                    </div>
                    <p className="text-gray-600">Manage your account settings and preferences</p>
                </div>

                {/* Settings Sections */}
                <div className="space-y-8">
                    {/* Account Section */}
                    <section className="bg-white rounded-xl border border-gray-200 p-6">
                        <h2 className="text-xl font-semibold text-gray-900 mb-6">Account</h2>
                        <AccountSection />
                    </section>

                    {/* Security Section */}
                    <section className="bg-white rounded-xl border border-gray-200 p-6">
                        <h2 className="text-xl font-semibold text-gray-900 mb-6">Security</h2>
                        <TwoFactorSection />
                    </section>

                    {/* Preferences Section */}
                    <section className="bg-white rounded-xl border border-gray-200 p-6">
                        <h2 className="text-xl font-semibold text-gray-900 mb-6">Preferences</h2>
                        <PreferencesSection />
                    </section>
                </div>
            </div>
        </Layout>
    );
}
