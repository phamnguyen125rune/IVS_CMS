'use client';

import { useCallback, useEffect, useState } from 'react';

import { useToast } from '@/components/ui';
import { settingService } from '@/services/setting.service';

import type { GeneralInfo, UpdateGeneralInfoRequest } from '@/types/setting.type';
import { createAddressMapEmbedUrl } from '@/utils/map-embed-url';

import { DEFAULT_GENERAL_INFO } from '../constants/settings.constants';

import { validateGeneralInfo } from '../utils/settings.validation';

const normalizeGeneralInfoMap = (data: GeneralInfo): GeneralInfo => {
  const mapEmbedUrl = data.mapEmbedUrl?.trim() || '';
  if (mapEmbedUrl && !/[?&]pb=$/.test(mapEmbedUrl)) {
    return data;
  }

  const address = data.address?.trim();
  return address ? { ...data, mapEmbedUrl: createAddressMapEmbedUrl(address) } : data;
};

export function useGeneralInfo() {
  const toast = useToast();
  const [info, setInfo] = useState<GeneralInfo>(DEFAULT_GENERAL_INFO);

  const [savedInfo, setSavedInfo] = useState<GeneralInfo>(DEFAULT_GENERAL_INFO);

  const [editInfo, setEditInfo] = useState<GeneralInfo>(DEFAULT_GENERAL_INFO);

  const [loading, setLoading] = useState(false);

  const [saving, setSaving] = useState(false);

  const [footerModalLoading, setFooterModalLoading] = useState(false);

  const [isFooterModalOpen, setIsFooterModalOpen] = useState(false);

  /**
   * GET general info.
   */
  const fetchGeneralInfo = useCallback(async (): Promise<GeneralInfo | null> => {
    try {
      setLoading(true);

      const response = await settingService.getGeneralInfo({ cache: 'no-store' });

      if (!response?.data) {
        return null;
      }

      const generalInfo = normalizeGeneralInfoMap(response.data);
      setInfo(generalInfo);
      setSavedInfo(generalInfo);

      return generalInfo;
    } catch (error) {
      console.error('Lỗi khi tải thông tin chung:', error);

      toast.error('Không thể tải thông tin website.');

      return null;
    } finally {
      setLoading(false);
    }
  }, [toast]);

  /**
   * Load dữ liệu lần đầu.
   */
  useEffect(() => {
    fetchGeneralInfo();
  }, [fetchGeneralInfo]);

  /**
   * Update field trong info.
   */
  const handleChange = <K extends keyof GeneralInfo>(key: K, value: GeneralInfo[K]) => {
    setInfo((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  /**
   * Update field trong editInfo.
   *
   * editInfo hoàn toàn độc lập với info.
   */
  const handleEditChange = (key: keyof GeneralInfo, value: string) => {
    setEditInfo((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  /**
   * Mở Footer modal.
   *
   * QUAN TRỌNG:
   * Luôn GET dữ liệu mới nhất trước khi mở modal.
   */
  const openFooterModal = async () => {
    try {
      setFooterModalLoading(true);

      const response = await settingService.getGeneralInfo({ cache: 'no-store' });

      if (!response?.data) {
        toast.error('Không tìm thấy thông tin website.');
        return;
      }

      const generalInfo = normalizeGeneralInfoMap(response.data);
      setInfo(generalInfo);

      setEditInfo({
        ...generalInfo,
      });

      setIsFooterModalOpen(true);
    } catch (error) {
      console.error('Lỗi khi tải dữ liệu Footer:', error);

      toast.error('Không thể tải dữ liệu hiện tại.');
    } finally {
      setFooterModalLoading(false);
    }
  };

  /**
   * Đóng modal.
   */
  const closeFooterModal = () => {
    if (saving) {
      return;
    }

    setIsFooterModalOpen(false);
  };

  /**
   * POST general info.
   */
  const handleSave = async (data: GeneralInfo, closeModal = false) => {
    const validationError = validateGeneralInfo(data);
    if (validationError) {
      toast.warning(validationError);
      return;
    }

    try {
      setSaving(true);

      const payload: UpdateGeneralInfoRequest = {
        logo: data.logo.trim(),

        companyName: data.companyName.trim(),

        websiteName: data.websiteName?.trim() || '',

        websiteDescription: data.websiteDescription?.trim() || '',

        email: data.email?.trim() || '',

        facebookLink: data.facebookLink?.trim() || '',

        twitterLink: data.twitterLink?.trim() || '',

        instagramLink: data.instagramLink?.trim() || '',

        linkedinLink: data.linkedinLink?.trim() || '',

        youtubeLink: data.youtubeLink?.trim() || '',

        zaloLink: data.zaloLink?.trim() || '',

        companyPhoneNumber: data.companyPhoneNumber?.trim() || '',

        address: data.address?.trim() || '',

        workingHours: data.workingHours?.trim() || '',

        mapEmbedUrl: data.mapEmbedUrl?.trim() || '',

        footerName: data.footerName?.trim() || '',
        footerLinks: data.footerLinks?.trim() || '',

        showTopbar: data.showTopbar ?? true,
        topbarAnnouncementText: data.topbarAnnouncementText?.trim() || '',
        topbarAnnouncementUrl: data.topbarAnnouncementUrl?.trim() || '',
        headerCtaText: data.headerCtaText?.trim() || '',
        headerCtaUrl: data.headerCtaUrl?.trim() || '',
        showHeaderSearch: data.showHeaderSearch ?? true,
        showThemeToggle: data.showThemeToggle ?? true,
        showLanguageSwitch: data.showLanguageSwitch ?? true,

        footerCopyright: data.footerCopyright?.trim() || '',
        showNewsletter: data.showNewsletter ?? true,
        newsletterTitle: data.newsletterTitle?.trim() || '',
        newsletterDesc: data.newsletterDesc?.trim() || '',
        footerColumnsJson: data.footerColumnsJson || '',
      };

      const response = await settingService.updateGeneralInfo(payload);

      if (!response?.data) {
        toast.error('Cập nhật thông tin website thất bại.');
        return;
      }

      /*
       * Luôn lấy dữ liệu BE trả về
       * làm source of truth.
       */
      setInfo(response.data);
      setSavedInfo(response.data);

      setEditInfo({
        ...response.data,
      });

      toast.success('Thông tin cấu hình đã được lưu thành công.');

      if (closeModal) {
        setIsFooterModalOpen(false);
      }
    } catch (error) {
      console.error('Lỗi lưu thông tin chung:', error);

      toast.error('Không thể cập nhật thông tin website.');
    } finally {
      setSaving(false);
    }
  };

  const discardChanges = () => {
    setInfo(savedInfo);
  };

  return {
    info,
    savedInfo,
    editInfo,

    loading,
    saving,
    footerModalLoading,
    isFooterModalOpen,

    fetchGeneralInfo,

    handleChange,
    handleEditChange,
    discardChanges,

    openFooterModal,
    closeFooterModal,

    handleSave,
  };
}
