import { supabase } from './supabaseClient';

export interface SiteSettingsData {
  id: number;
  site_name: string;
  site_tagline: string;
  logo_url: string;
  favicon_url: string;
  support_email: string;
  facebook_url: string;
  youtube_url: string;
  instagram_url: string;
  maintenance_mode: boolean;
  registration_enabled: boolean;
  updated_at?: string;

  // Additional Website Settings fields
  hero_title?: string;
  hero_subtitle?: string;
  footer_text?: string;
  discord_url?: string;
  linkedin_url?: string;
  privacy_policy?: string;
  terms_of_service?: string;
  theme_color?: string;
}

export const FALLBACK_SITE_SETTINGS: SiteSettingsData = {
  id: 1,
  site_name: 'MetaExpress',
  site_tagline: 'Next-Gen Enterprise AI Metadata & Content Suite',
  logo_url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=120&q=80',
  favicon_url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=32&q=80',
  support_email: 'support@metaexpress.ai',
  facebook_url: '',
  youtube_url: '',
  instagram_url: '',
  maintenance_mode: false,
  registration_enabled: true,
  hero_title: 'Next-Gen Enterprise AI Metadata & Content Suite',
  hero_subtitle: 'Automate stock metadata generation, multi-model AI synthesis, and asset distribution with MetaExpress.',
  footer_text: '© 2026 MetaExpress. All rights reserved.',
  discord_url: '',
  linkedin_url: '',
  privacy_policy: 'MetaExpress respects user privacy. All AI metadata operations are securely processed.',
  terms_of_service: 'By using MetaExpress, you agree to adhere to standard usage policies.',
  theme_color: 'blue',
};

/**
 * Fetch the site settings row (id = 1) from public.site_settings.
 * Fallback to site_name = "MetaExpress" if loading fails or row is missing.
 */
export async function getSiteSettings(): Promise<SiteSettingsData> {
  if (!supabase) {
    return FALLBACK_SITE_SETTINGS;
  }

  try {
    await supabase.auth.getSession();

    const { data, error } = await supabase
      .from('site_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle();

    if (error) {
      console.warn('Supabase site_settings fetch error:', error.message, error);
      return FALLBACK_SITE_SETTINGS;
    }

    if (!data) {
      // Row id = 1 does not exist yet. Attempt to insert initial default row 1.
      const { data: inserted, error: insertErr } = await supabase
        .from('site_settings')
        .insert([{ ...FALLBACK_SITE_SETTINGS, id: 1 }])
        .select()
        .maybeSingle();

      if (insertErr) {
        console.error('Exact Supabase insert error for site_settings:', insertErr.message, insertErr);
      } else if (inserted) {
        return { ...FALLBACK_SITE_SETTINGS, ...inserted };
      }

      return FALLBACK_SITE_SETTINGS;
    }

    return {
      ...FALLBACK_SITE_SETTINGS,
      ...data,
      site_name: data.site_name?.trim() ? data.site_name : FALLBACK_SITE_SETTINGS.site_name,
    };
  } catch (err) {
    console.warn('Error reading site_settings:', err);
    return FALLBACK_SITE_SETTINGS;
  }
}

/**
 * Update public.site_settings where id = 1.
 */
export async function updateSiteSettings(
  updatedFields: Partial<SiteSettingsData>
): Promise<{ success: boolean; message: string; data?: SiteSettingsData }> {
  if (!supabase) {
    return { success: false, message: 'Supabase client is not connected.' };
  }

  try {
    // 1. Verify authenticated JWT session before updating
    const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
    if (sessionErr) {
      console.error('Supabase getSession error before updating site_settings:', sessionErr.message, sessionErr);
    }
    if (!sessionData?.session) {
      console.warn('No active Supabase JWT session found in client before updating site_settings.');
    } else {
      console.log('Authenticated session verified for site_settings update. User ID:', sessionData.session.user?.id);
    }

    // List of known, valid columns in public.site_settings table
    const validColumns = [
      'site_name',
      'site_tagline',
      'logo_url',
      'favicon_url',
      'support_email',
      'facebook_url',
      'youtube_url',
      'instagram_url',
      'maintenance_mode',
      'registration_enabled',
      'hero_title',
      'hero_subtitle',
      'footer_text',
      'discord_url',
      'linkedin_url',
      'privacy_policy',
      'terms_of_service',
      'theme_color',
      'subscription_enabled',
      'bd_subscription_enabled',
      'international_subscription_enabled',
      'default_billing_region',
      'subscription_settings',
      'updated_at',
    ];

    // Filter payload to only include valid site_settings table columns
    const payload: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };

    for (const key of validColumns) {
      if (key !== 'updated_at' && key in updatedFields && (updatedFields as any)[key] !== undefined) {
        payload[key] = (updatedFields as any)[key];
      }
    }

    // 2. Perform update where id = 1
    const { data, error } = await supabase
      .from('site_settings')
      .update(payload)
      .eq('id', 1)
      .select()
      .maybeSingle();

    if (error) {
      console.error('Exact Supabase error returned from update() on public.site_settings:', error.message, error);

      // Fallback: If update fails, try upserting id = 1
      const { data: upsertData, error: upsertErr } = await supabase
        .from('site_settings')
        .upsert({ id: 1, ...payload })
        .select()
        .maybeSingle();

      if (upsertErr) {
        console.error('Exact Supabase error returned from upsert() on public.site_settings:', upsertErr.message, upsertErr);
        return {
          success: false,
          message: `Failed to save settings: ${error.message || upsertErr.message}`,
        };
      }

      return {
        success: true,
        message: 'Website settings successfully updated in Supabase!',
        data: { ...FALLBACK_SITE_SETTINGS, ...upsertData },
      };
    }

    if (!data) {
      // No row was updated because row id = 1 didn't exist yet
      const { data: insertedData, error: insertErr } = await supabase
        .from('site_settings')
        .upsert({ id: 1, ...payload })
        .select()
        .maybeSingle();

      if (insertErr) {
        console.error('Exact Supabase error returned from upsert() for missing row on public.site_settings:', insertErr.message, insertErr);
        return {
          success: false,
          message: `Failed to insert initial site settings: ${insertErr.message}`,
        };
      }

      return {
        success: true,
        message: 'Website settings successfully saved to Supabase!',
        data: { ...FALLBACK_SITE_SETTINGS, ...insertedData },
      };
    }

    return {
      success: true,
      message: 'Website settings successfully updated in Supabase!',
      data: { ...FALLBACK_SITE_SETTINGS, ...data },
    };
  } catch (err: any) {
    console.error('Exception updating site_settings in Supabase:', err);
    return {
      success: false,
      message: err?.message || 'An unexpected error occurred while saving settings.',
    };
  }
}

/**
 * Upload branding file (logo or favicon) to "site-assets" storage bucket.
 * Organized paths: branding/logo/ or branding/favicon/
 */
export async function uploadSiteAsset(
  type: 'logo' | 'favicon',
  file: File
): Promise<{ success: boolean; url?: string; message: string }> {
  if (!supabase) {
    return { success: false, message: 'Supabase client is not available.' };
  }

  // Validate file size (max 5MB)
  if (file.size > 5 * 1024 * 1024) {
    return {
      success: false,
      message: 'File size exceeds 5MB limit. Please upload a smaller image file.',
    };
  }

  // Validate image file type
  const validExtensions = ['png', 'jpg', 'jpeg', 'webp', 'svg', 'gif', 'ico'];
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const isImageMime = file.type.startsWith('image/');
  
  if (!isImageMime && !validExtensions.includes(ext)) {
    return {
      success: false,
      message: 'Invalid file type. Please upload a valid image file (PNG, JPG, WEBP, SVG, GIF, ICO).',
    };
  }

  const path = `branding/${type}/${type}_${Date.now()}_${file.name.replace(/[^a-zA-Z0-9_.-]/g, '_')}`;

  try {
    const { error: uploadErr } = await supabase.storage
      .from('site-assets')
      .upload(path, file, {
        upsert: true,
        contentType: file.type || (type === 'favicon' ? 'image/x-icon' : 'image/png'),
      });

    if (uploadErr) {
      console.error('Storage bucket site-assets error:', uploadErr);
      return {
        success: false,
        message: `Storage upload failed: ${uploadErr.message}. Please verify that the 'site-assets' bucket exists in Supabase Storage.`,
      };
    }

    const { data: urlData } = supabase.storage
      .from('site-assets')
      .getPublicUrl(path);

    if (!urlData?.publicUrl) {
      return {
        success: false,
        message: 'File uploaded, but failed to generate public access URL.',
      };
    }

    return {
      success: true,
      url: urlData.publicUrl,
      message: `${type === 'logo' ? 'Logo' : 'Favicon'} asset uploaded successfully to 'site-assets'!`,
    };
  } catch (err: any) {
    return {
      success: false,
      message: err?.message || 'Storage bucket operation failed.',
    };
  }
}
