'use client';

import { useState, useEffect } from 'react';
import { bannerService } from '@/services/banner.service';
import { postService } from '@/services/post.service';
import { settingService } from '@/services/setting.service';
import { homeSettingService } from '@/services/home-setting.service';
import type { Banner } from '@/types/banner.type';
import type { ResPostListDTO } from '@/types/post.type';
import type { GeneralInfo } from '@/types/setting.type';
import type { HomeContentState } from '@/types/home-setting.type';
import { buildHomeContentState } from '@/types/home-setting.type';
import HomeView from './HomeView';

export default function Home() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [posts, setPosts] = useState<ResPostListDTO[]>([]);
  const [generalInfo, setGeneralInfo] = useState<GeneralInfo | null>(null);
  const [homeContent, setHomeContent] = useState<HomeContentState>(() =>
    buildHomeContentState(null)
  );

  useEffect(() => {
    const fetchBanners = async () => {
      try {
        let res = await bannerService.getPublicBanners('HOME_HERO');
        if (!res?.data || res.data.length === 0) {
          res = await bannerService.getPublicBanners('');
        }
        if (res?.data && res.data.length > 0) {
          setBanners(res.data);
        }
      } catch (err) {
        console.warn('Lỗi tải banner trang chủ, sử dụng dữ liệu mặc định:', err);
      }
    };

    const fetchHomeSettings = async () => {
      try {
        const res = await homeSettingService.getSetting();
        if (res?.data) {
          setHomeContent(buildHomeContentState(res.data));
        }
      } catch (err) {
        console.warn('Lỗi tải cấu hình trang chủ, sử dụng mặc định:', err);
      }
    };

    fetchBanners();
    fetchHomeSettings();
  }, []);

  useEffect(() => {
    const fetchPosts = async () => {
      try {
        const res = await postService.getPublicPosts({}, 1, 3);
        if (res?.result && res.result.length > 0) {
          setPosts(res.result);
        }
      } catch (err) {
        console.warn('Lỗi tải bài viết trang chủ:', err);
      }
    };
    fetchPosts();
  }, []);

  useEffect(() => {
    const fetchGeneralInfo = async () => {
      try {
        const res = await settingService.getGeneralInfo();
        if (res?.data) {
          setGeneralInfo(res.data);
        }
      } catch {
        // fallback
      }
    };
    fetchGeneralInfo();
  }, []);

  return (
    <HomeView
      banners={banners}
      homeContent={homeContent}
      posts={posts}
      generalInfo={generalInfo}
    />
  );
}
