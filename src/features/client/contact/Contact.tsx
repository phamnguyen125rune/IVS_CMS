'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

import {
  AlertCircle,
  CheckCircle,
  Clock,
  ExternalLink,
  FileText,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Send,
  UploadCloud,
  X,
} from 'lucide-react';

import type {
  FormCategory,
  FormDetailFormData,
  FormDetailFormErrors,
  JobApplicationCategory,
} from '@/types/contact.type';

import TurnstileWidget from '@/components/shared/TurnstileWidget';
import { FormDetailService } from '@/services/contact.service';
import { securityService } from '@/services/security.service';
import { settingService } from '@/services/setting.service';
import type { PublicSecurityPolicy } from '@/types/security.type';
import type { GeneralInfo } from '@/types/setting.type';
import SecurityPolicy from '@/features/client/legal/SecurityPolicy';
import {
  createAddressMapEmbedUrl,
  extractMapUrl,
  isGoogleMapsUrl,
  resolveMapEmbedUrl,
} from '@/utils/map-embed-url';

export default function Contact() {
  // ================================
  // Initial form
  // ================================

  const initialForm: FormDetailFormData = {
    fullName: '',
    email: '',
    phoneNumber: '',
    company: '',
    formCategoryId: 0,
    message: '',
    consent: false,
  };

  // ================================
  // State
  // ================================

  const [form, setForm] = useState<FormDetailFormData>(initialForm);

  const [categories, setCategories] = useState<FormCategory[]>([]);
  const [jobCategories, setJobCategories] = useState<JobApplicationCategory[]>([]);

  const [generalInfo, setGeneralInfo] = useState<GeneralInfo | null>(null);

  const [errors, setErrors] = useState<FormDetailFormErrors>({});

  const [submitted, setSubmitted] = useState(false);

  const [loading, setLoading] = useState(false);

  const [generalInfoLoading, setGeneralInfoLoading] = useState(true);

  const [serverError, setServerError] = useState<string | null>(null);
  const [publicPolicy, setPublicPolicy] = useState<PublicSecurityPolicy | null>(null);
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaResetSignal, setCaptchaResetSignal] = useState(0);

  const showContactCaptcha = Boolean(
    publicPolicy?.captchaEnabled && publicPolicy.captchaSiteKey && publicPolicy.captchaContactForm
  );

  const handleCaptchaVerify = useCallback((token: string) => setCaptchaToken(token), []);
  const handleCaptchaExpire = useCallback(() => setCaptchaToken(''), []);

  const [activeForm, setActiveForm] = useState<'consultation' | 'recruitment'>('consultation');
  const [recruitment, setRecruitment] = useState({
    fullname: '',
    email: '',
    phone: '',
    position: '',
    portfolio: '',
    salary: '',
    note: '',
    consent: false,
  });
  const [recruitmentErrors, setRecruitmentErrors] = useState<Record<string, string>>({});
  const [cvFile, setCvFile] = useState<File | null>(null);
  const cvInputRef = useRef<HTMLInputElement>(null);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);

  useEffect(() => {
    if (!showPrivacyModal) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowPrivacyModal(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showPrivacyModal]);

  // ================================
  // Load categories
  // ================================

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await FormDetailService.getAllCategories();
        const jobRes = await FormDetailService.getJobApplicationCategories();

        if (res?.data) {
          setCategories(res.data);
        }
        if (jobRes?.data) {
          setJobCategories(jobRes.data);
        }
      } catch (error) {
        console.error('Lỗi khi tải danh mục form:', error);
      }
    };

    fetchCategories();
  }, []);

  // ================================
  // Load general information
  // ================================

  useEffect(() => {
    let mounted = true;

    const fetchGeneralInfo = async () => {
      try {
        const res = await settingService.getGeneralInfo({ cache: 'no-store' });

        if (mounted && res?.data) {
          setGeneralInfo(res.data);
        }
      } catch (error) {
        console.error('Lỗi khi tải thông tin liên hệ:', error);
      } finally {
        if (mounted) {
          setGeneralInfoLoading(false);
        }
      }
    };

    fetchGeneralInfo();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    securityService
      .getPublicPolicy()
      .then((policy) => {
        if (mounted) setPublicPolicy(policy);
      })
      .catch(() => {
        if (mounted) setPublicPolicy(null);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // ================================
  // Validation
  // ================================

  const validate = (): FormDetailFormErrors => {
    const e: FormDetailFormErrors = {};

    if (!form.fullName.trim()) {
      e.fullName = 'Vui lòng nhập họ và tên';
    }

    if (!form.email.trim()) {
      e.email = 'Vui lòng nhập địa chỉ email';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      e.email = 'Địa chỉ email không hợp lệ';
    }

    if (!form.phoneNumber.trim()) {
      e.phoneNumber = 'Vui lòng nhập số điện thoại';
    } else if (!/^[0-9]{9,11}$/.test(form.phoneNumber.replace(/\s/g, ''))) {
      e.phoneNumber = 'Số điện thoại không hợp lệ';
    }

    if (form.formCategoryId === 0) {
      e.formCategoryId = 'Vui lòng chọn danh mục dịch vụ';
    }

    if (!form.message.trim()) {
      e.message = 'Vui lòng nhập nội dung tin nhắn';
    }

    if (!form.consent) {
      e.consent = 'Bạn cần đồng ý với điều khoản bảo mật';
    }

    return e;
  };

  // ================================
  // Submit
  // ================================

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setServerError(null);

    const validationErrors = validate();

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    if (showContactCaptcha && !captchaToken) {
      setServerError('Vui lòng hoàn thành xác minh CAPTCHA.');
      return;
    }

    setLoading(true);

    try {
      await FormDetailService.submitForm({
        fullName: form.fullName,
        email: form.email,
        phoneNumber: form.phoneNumber,
        company: form.company,
        formCategoryId: Number(form.formCategoryId),
        message: form.message,
        ...(showContactCaptcha ? { captchaToken } : {}),
      });

      setCaptchaToken('');
      setCaptchaResetSignal((value) => value + 1);
      setSubmitted(true);
      setErrors({});
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : 'Có lỗi xảy ra khi gửi yêu cầu. Vui lòng thử lại sau!';

      setCaptchaToken('');
      setCaptchaResetSignal((value) => value + 1);
      setServerError(message);
    } finally {
      setLoading(false);
    }
  };

  // ================================
  // Form field helper
  // ================================

  const setField = <K extends keyof FormDetailFormData>(key: K, value: FormDetailFormData[K]) => {
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));

    if (errors[key]) {
      setErrors((prev) => ({
        ...prev,
        [key]: undefined,
      }));
    }
  };

  // ================================
  // Input class
  // ================================

  const inputClass = (key: keyof FormDetailFormErrors) => {
    const hasError = Boolean(errors[key]);

    return `
      w-full
      px-3.5
      py-2.5
      border
      rounded-xl
      text-sm
      outline-none
      transition-all
      focus:ring-2
      placeholder:text-[var(--text-placeholder)]
      ${
        hasError
          ? 'border-red-300 bg-red-50 focus:border-red-400 focus:ring-red-100'
          : 'focus:border-[var(--primary)] focus:ring-[var(--primary-light)]'
      }
    `;
  };

  // ================================
  // Reset form
  // ================================

  const handleReset = () => {
    setSubmitted(false);
    setForm(initialForm);
    setErrors({});
    setServerError(null);
    setCaptchaToken('');
    setCaptchaResetSignal((value) => value + 1);
    setRecruitment({
      fullname: '',
      email: '',
      phone: '',
      position: '',
      portfolio: '',
      salary: '',
      note: '',
      consent: false,
    });
    setRecruitmentErrors({});
    setCvFile(null);
    if (cvInputRef.current) cvInputRef.current.value = '';
  };

  const setRecruitmentField = (key: keyof typeof recruitment, value: string | boolean) => {
    setRecruitment((prev) => ({ ...prev, [key]: value }));
    if (recruitmentErrors[key]) {
      setRecruitmentErrors((prev) => ({ ...prev, [key]: '' }));
    }
  };

  const selectCvFile = (file?: File, input?: HTMLInputElement | null) => {
    if (!file) return;
    const hasPdfExtension = /\.pdf$/i.test(file.name);
    const hasPdfMimeType = !file.type || file.type.toLowerCase() === 'application/pdf';
    if (!hasPdfExtension || !hasPdfMimeType) {
      setRecruitmentErrors((prev) => ({
        ...prev,
        cv: 'Chỉ cho phép tải lên file định dạng PDF (.pdf).',
      }));
      setCvFile(null);
      if (input) input.value = '';
      if (cvInputRef.current) cvInputRef.current.value = '';
      return;
    }
    setRecruitmentErrors((prev) => ({ ...prev, cv: '' }));
    if (file.size > 5 * 1024 * 1024) {
      setRecruitmentErrors((prev) => ({ ...prev, cv: 'Dung lượng CV không được vượt quá 5MB.' }));
      setCvFile(null);
      if (input) input.value = '';
      if (cvInputRef.current) cvInputRef.current.value = '';
      return;
    }
    setCvFile(file);
  };

  const handleRecruitmentSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setServerError(null);
    const nextErrors: Record<string, string> = {};
    if (!recruitment.fullname.trim()) nextErrors.fullname = 'Vui lòng nhập họ và tên';
    if (!recruitment.email.trim()) nextErrors.email = 'Vui lòng nhập địa chỉ email';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recruitment.email))
      nextErrors.email = 'Địa chỉ email không hợp lệ';
    if (!recruitment.phone.trim()) nextErrors.phone = 'Vui lòng nhập số điện thoại';
    else if (!/^[0-9]{9,11}$/.test(recruitment.phone.replace(/\s/g, '')))
      nextErrors.phone = 'Số điện thoại không hợp lệ';
    if (!recruitment.position) nextErrors.position = 'Vui lòng chọn vị trí ứng tuyển';
    if (!cvFile) nextErrors.cv = 'Vui lòng tải lên CV';
    else if (
      !/\.pdf$/i.test(cvFile.name) ||
      (cvFile.type && cvFile.type.toLowerCase() !== 'application/pdf')
    ) {
      nextErrors.cv = 'Chỉ cho phép tải lên file định dạng PDF (.pdf).';
    }
    if (!recruitment.consent) nextErrors.consent = 'Bạn cần đồng ý để gửi hồ sơ';
    if (Object.keys(nextErrors).length > 0) {
      setRecruitmentErrors(nextErrors);
      return;
    }
    if (!cvFile) return;
    setLoading(true);
    try {
      await FormDetailService.submitJobApplication(
        {
          fullName: recruitment.fullname,
          email: recruitment.email,
          phoneNumber: recruitment.phone,
          position: recruitment.position,
          portfolioUrl: recruitment.portfolio,
          expectedSalary: recruitment.salary,
          note: recruitment.note,
          consentAccepted: recruitment.consent,
        },
        cvFile
      );
      setSubmitted(true);
      setRecruitmentErrors({});
    } catch (error: unknown) {
      setServerError(
        error instanceof Error ? error.message : 'Không thể gửi hồ sơ. Vui lòng thử lại.'
      );
    } finally {
      setLoading(false);
    }
  };

  // ================================
  // Dynamic contact information
  // ================================

  const contactInformation = [
    {
      icon: MapPin,
      label: 'Địa chỉ',
      value: generalInfo?.address || 'Chưa cập nhật',
      color: 'text-blue-600 bg-blue-50',
    },
    {
      icon: Phone,
      label: 'Điện thoại',
      value: generalInfo?.companyPhoneNumber || 'Chưa cập nhật',
      color: 'text-emerald-600 bg-emerald-50',
    },
    {
      icon: Mail,
      label: 'Email',
      value: generalInfo?.email || 'Chưa cập nhật',
      color: 'text-violet-600 bg-violet-50',
    },
    {
      icon: Clock,
      label: 'Giờ làm việc',
      value: generalInfo?.workingHours || 'Chưa cập nhật',
      color: 'text-amber-600 bg-amber-50',
    },
  ];

  const address = generalInfo?.address?.trim() || '';
  const configuredMapUrl = extractMapUrl(generalInfo?.mapEmbedUrl || '');
  let contactMapEmbedUrl = '';
  let openMapsUrl = '';

  if (configuredMapUrl && isGoogleMapsUrl(configuredMapUrl)) {
    try {
      contactMapEmbedUrl = resolveMapEmbedUrl(configuredMapUrl);
      openMapsUrl = configuredMapUrl;
    } catch {
      // Fall back to the configured address when the stored map URL is incomplete.
    }
  }

  if (!contactMapEmbedUrl && address) {
    contactMapEmbedUrl = resolveMapEmbedUrl(createAddressMapEmbedUrl(address));
  }

  if (!openMapsUrl && address) {
    openMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
  }

  // ================================
  // Render
  // ================================

  return (
    <div
      className="min-h-screen"
      style={{
        background: 'var(--background)',
        color: 'var(--foreground)',
      }}
    >
      {/* =========================================
          Hero Header
      ========================================== */}

      <section
        className="py-16"
        style={{
          background: `linear-gradient(
            135deg,
            var(--hero-start) 0%,
            var(--hero-middle) 100%
          )`,
        }}
      >
        <div className="max-w-7xl mx-auto px-6">
          <div
            className="text-sm font-semibold uppercase tracking-widest mb-3"
            style={{ color: 'var(--primary)' }}
          >
            Liên hệ
          </div>

          <h1 className="font-display text-4xl font-bold text-white mb-3">
            Hãy kết nối với chúng tôi
          </h1>

          <p className="text-base max-w-xl" style={{ color: 'var(--dark-text-secondary)' }}>
            {generalInfo?.websiteDescription ||
              `Đội ngũ chuyên gia của ${
                generalInfo?.companyName || 'CMS'
              } sẵn sàng lắng nghe và tư vấn giải pháp phù hợp nhất cho doanh nghiệp của bạn.`}
          </p>
        </div>
      </section>

      {/* =========================================
          Main Container
      ========================================== */}

      <div className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-12">
          {/* =====================================
              Left: Contact information
          ====================================== */}

          <div className="lg:col-span-2 space-y-6">
            <div>
              <h2 className="font-display text-2xl font-bold mb-5" style={{ color: 'var(--text)' }}>
                Thông tin liên hệ
              </h2>

              <div className="space-y-4">
                {contactInformation.map(({ icon: Icon, label, value, color }) => (
                  <div key={label} className="flex items-start gap-4">
                    {/* Decorative icon color - giữ nguyên */}
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}
                    >
                      <Icon size={18} />
                    </div>

                    <div>
                      <div
                        className="text-xs font-semibold uppercase tracking-wide mb-1"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {label}
                      </div>

                      <div
                        className="text-sm whitespace-pre-line leading-relaxed"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {generalInfoLoading ? 'Đang tải...' : value}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* =================================
                Google Map
            ================================== */}

            <div
              className="rounded-2xl overflow-hidden border aspect-video relative shadow-sm"
              style={{
                background: 'var(--surface-tertiary)',
                borderColor: 'var(--border)',
              }}
            >
              {contactMapEmbedUrl ? (
                <iframe
                  key={contactMapEmbedUrl}
                  title={`Bản đồ vị trí ${generalInfo?.companyName || 'công ty'}`}
                  src={contactMapEmbedUrl}
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen={false}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              ) : (
                <div
                  className="absolute inset-0 flex items-center justify-center text-sm"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Chưa cập nhật bản đồ
                </div>
              )}
            </div>

            {openMapsUrl && (
              <a
                href={openMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-2 text-sm font-medium hover:underline"
                style={{ color: 'var(--primary)' }}
              >
                <ExternalLink size={15} />
                Mở trong Maps
              </a>
            )}
          </div>

          {/* =====================================
              Right: Contact form
          ====================================== */}

          <div className="lg:col-span-3">
            {submitted ? (
              /* =================================
                 Success state
              ================================== */

              <div className="h-full flex items-center justify-center">
                <div
                  className="text-center py-16 px-8 rounded-2xl border w-full shadow-sm"
                  style={{
                    background: 'var(--success-light)',
                    borderColor: 'var(--border)',
                  }}
                >
                  <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-4">
                    <CheckCircle size={32} className="text-emerald-600" />
                  </div>

                  <h3
                    className="font-display font-bold text-xl mb-2"
                    style={{ color: 'var(--text)' }}
                  >
                    Gửi yêu cầu thành công!
                  </h3>

                  <p
                    className="mb-6 max-w-md mx-auto text-sm"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Cảm ơn bạn đã liên hệ. Đội ngũ {generalInfo?.companyName || 'CMS'} đã nhận được
                    thông tin và sẽ phản hồi trong vòng 24 giờ làm việc.
                  </p>

                  <button
                    type="button"
                    onClick={handleReset}
                    className="px-6 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-md"
                    style={{
                      background: 'var(--primary)',
                      color: 'var(--primary-foreground)',
                    }}
                  >
                    Gửi yêu cầu khác
                  </button>
                </div>
              </div>
            ) : (
              /* =================================
                 Form
              ================================== */

              <div
                className="rounded-2xl border p-8 shadow-sm"
                style={{
                  background: 'var(--surface)',
                  borderColor: 'var(--border)',
                }}
              >
                <div
                  className="mb-6 grid grid-cols-2 rounded-xl border p-1"
                  style={{ borderColor: 'var(--border)', background: 'var(--surface-secondary)' }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveForm('consultation');
                      setServerError(null);
                      setCaptchaToken('');
                    }}
                    className="rounded-lg px-3 py-2.5 text-sm font-semibold"
                    style={{
                      background: activeForm === 'consultation' ? 'var(--surface)' : 'transparent',
                      color:
                        activeForm === 'consultation' ? 'var(--primary)' : 'var(--text-secondary)',
                      boxShadow:
                        activeForm === 'consultation' ? '0 1px 3px rgba(0,0,0,.08)' : 'none',
                    }}
                  >
                    Gửi yêu cầu tư vấn
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveForm('recruitment');
                      setServerError(null);
                      setCaptchaToken('');
                    }}
                    className="rounded-lg px-3 py-2.5 text-sm font-semibold"
                    style={{
                      background: activeForm === 'recruitment' ? 'var(--surface)' : 'transparent',
                      color:
                        activeForm === 'recruitment' ? 'var(--primary)' : 'var(--text-secondary)',
                      boxShadow:
                        activeForm === 'recruitment' ? '0 1px 3px rgba(0,0,0,.08)' : 'none',
                    }}
                  >
                    Ứng tuyển vị trí
                  </button>
                </div>
                {activeForm === 'consultation' ? (
                  <>
                    <h2
                      className="font-display text-2xl font-bold mb-2"
                      style={{ color: 'var(--text)' }}
                    >
                      Gửi yêu cầu tư vấn
                    </h2>

                    <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>
                      Điền thông tin bên dưới, chúng tôi sẽ liên hệ lại trong 24 giờ.
                    </p>

                    {/* Server error */}

                    {serverError && (
                      <div
                        className="mb-4 p-3 rounded-xl text-xs flex items-center gap-2"
                        style={{
                          background: 'var(--error-light)',
                          border: '1px solid var(--border)',
                          color: 'var(--error)',
                        }}
                      >
                        <AlertCircle size={14} className="shrink-0" />
                        <span>{serverError}</span>
                      </div>
                    )}

                    <form onSubmit={handleSubmit} noValidate className="space-y-4">
                      {/* =================================
                      Full name + Email
                  ================================== */}

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label
                            className="block text-xs font-medium mb-1.5"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            Họ và tên <span className="text-red-500">*</span>
                          </label>

                          <input
                            name="fullname"
                            value={form.fullName}
                            onChange={(e) => setField('fullName', e.target.value)}
                            placeholder="Nguyễn Văn A"
                            className={inputClass('fullName')}
                            style={{
                              background: 'var(--surface)',
                              color: 'var(--text)',
                              borderColor: errors.fullName ? undefined : 'var(--border)',
                            }}
                          />

                          {errors.fullName && (
                            <p className="flex items-center gap-1 text-xs text-red-500 mt-1">
                              <AlertCircle size={11} />
                              {errors.fullName}
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            className="block text-xs font-medium mb-1.5"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            Email <span className="text-red-500">*</span>
                          </label>

                          <input
                            name="email"
                            type="email"
                            value={form.email}
                            onChange={(e) => setField('email', e.target.value)}
                            placeholder="email@company.vn"
                            className={inputClass('email')}
                            style={{
                              background: 'var(--surface)',
                              color: 'var(--text)',
                              borderColor: errors.email ? undefined : 'var(--border)',
                            }}
                          />

                          {errors.email && (
                            <p className="flex items-center gap-1 text-xs text-red-500 mt-1">
                              <AlertCircle size={11} />
                              {errors.email}
                            </p>
                          )}
                        </div>

                        {/* =================================
                        Phone
                    ================================== */}

                        <div>
                          <label
                            className="block text-xs font-medium mb-1.5"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            Số điện thoại <span className="text-red-500">*</span>
                          </label>

                          <input
                            name="phone"
                            value={form.phoneNumber}
                            onChange={(e) => setField('phoneNumber', e.target.value)}
                            placeholder="0900 000 000"
                            className={inputClass('phoneNumber')}
                            style={{
                              background: 'var(--surface)',
                              color: 'var(--text)',
                              borderColor: errors.phoneNumber ? undefined : 'var(--border)',
                            }}
                          />

                          {errors.phoneNumber && (
                            <p className="flex items-center gap-1 text-xs text-red-500 mt-1">
                              <AlertCircle size={11} />
                              {errors.phoneNumber}
                            </p>
                          )}
                        </div>

                        {/* =================================
                        Company
                    ================================== */}

                        <div>
                          <label
                            className="block text-xs font-medium mb-1.5"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            Công ty
                          </label>

                          <input
                            name="company"
                            value={form.company || ''}
                            onChange={(e) => setField('company', e.target.value)}
                            placeholder="Tên công ty (nếu có)"
                            className={inputClass('company')}
                            style={{
                              background: 'var(--surface)',
                              color: 'var(--text)',
                              borderColor: errors.company ? undefined : 'var(--border)',
                            }}
                          />
                        </div>
                      </div>

                      {/* =================================
                      Category
                  ================================== */}

                      <div>
                        <label
                          className="block text-xs font-medium mb-1.5"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          Danh mục yêu cầu <span className="text-red-500">*</span>
                        </label>

                        <select
                          name="formCategoryId"
                          value={form.formCategoryId}
                          onChange={(e) => setField('formCategoryId', Number(e.target.value))}
                          className={inputClass('formCategoryId')}
                          style={{
                            background: 'var(--surface)',
                            color: 'var(--text)',
                            borderColor: errors.formCategoryId ? undefined : 'var(--border)',
                          }}
                        >
                          <option value={0}>-- Chọn dịch vụ --</option>

                          {categories.map((cat) => (
                            <option key={cat.formCategoryId} value={cat.formCategoryId}>
                              {cat.categoryName}
                            </option>
                          ))}
                        </select>

                        {errors.formCategoryId && (
                          <p className="flex items-center gap-1 text-xs text-red-500 mt-1">
                            <AlertCircle size={11} />
                            {errors.formCategoryId}
                          </p>
                        )}
                      </div>

                      {/* =================================
                      Message
                  ================================== */}

                      <div>
                        <label
                          className="block text-xs font-medium mb-1.5"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          Nội dung tin nhắn <span className="text-red-500">*</span>
                        </label>

                        <textarea
                          name="message"
                          rows={4}
                          value={form.message}
                          onChange={(e) => setField('message', e.target.value)}
                          placeholder="Mô tả nhu cầu, quy mô dự án và thông tin khác bạn muốn chia sẻ..."
                          className={`${inputClass('message')} resize-none`}
                          style={{
                            background: 'var(--surface)',
                            color: 'var(--text)',
                            borderColor: errors.message ? undefined : 'var(--border)',
                          }}
                        />

                        {errors.message && (
                          <p className="flex items-center gap-1 text-xs text-red-500 mt-1">
                            <AlertCircle size={11} />
                            {errors.message}
                          </p>
                        )}
                      </div>

                      {/* =================================
                      Consent
                  ================================== */}

                      <div>
                        <div className="flex items-start gap-2">
                          <input
                            type="checkbox"
                            id="consent"
                            name="consent"
                            checked={form.consent}
                            onChange={(e) => setField('consent', e.target.checked)}
                            className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                          />

                          <label
                            htmlFor="consent"
                            className="text-xs select-none cursor-pointer"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            Tôi đồng ý với{' '}
                            <button
                              type="button"
                              onClick={(event) => {
                                event.preventDefault();
                                event.stopPropagation();
                                setShowPrivacyModal(true);
                              }}
                              className="text-[var(--primary)] hover:underline"
                              style={{ color: 'var(--primary)' }}
                            >
                              Chính sách bảo mật
                            </button>{' '}
                            và cho phép {generalInfo?.companyName || 'CMS'} liên hệ với tôi theo
                            thông tin đã cung cấp.
                          </label>
                        </div>

                        {errors.consent && (
                          <p className="flex items-center gap-1 text-xs text-red-500 mt-1">
                            <AlertCircle size={11} />
                            {errors.consent}
                          </p>
                        )}
                      </div>

                      {showContactCaptcha && publicPolicy && (
                        <div className="flex justify-center pt-1">
                          <TurnstileWidget
                            siteKey={publicPolicy.captchaSiteKey}
                            onVerify={handleCaptchaVerify}
                            onExpire={handleCaptchaExpire}
                            onError={handleCaptchaExpire}
                            resetSignal={captchaResetSignal}
                          />
                        </div>
                      )}

                      {/* =================================
                      Submit
                  ================================== */}

                      <button
                        type="submit"
                        disabled={loading}
                        className="
                      w-full
                      flex
                      items-center
                      justify-center
                      gap-2
                      py-3
                      rounded-xl
                      font-semibold
                      text-sm
                      transition-all
                      disabled:opacity-70
                      disabled:cursor-not-allowed
                      shadow-md
                    "
                        style={{
                          background: 'var(--primary)',
                          color: 'var(--primary-foreground)',
                        }}
                      >
                        {loading ? (
                          <>
                            <Loader2 size={16} className="animate-spin" />
                            Đang gửi yêu cầu...
                          </>
                        ) : (
                          <>
                            <Send size={16} />
                            Gửi yêu cầu tư vấn
                          </>
                        )}
                      </button>
                    </form>
                  </>
                ) : (
                  <>
                    <h2
                      className="mb-2 font-display text-2xl font-bold"
                      style={{ color: 'var(--text)' }}
                    >
                      Ứng tuyển vị trí
                    </h2>
                    <p className="mb-6 text-sm" style={{ color: 'var(--text-muted)' }}>
                      Gửi hồ sơ ứng tuyển đến đội ngũ tuyển dụng của chúng tôi.
                    </p>
                    <form
                      onSubmit={handleRecruitmentSubmit}
                      noValidate
                      className="space-y-4"
                      onDragOver={(event) => event.preventDefault()}
                    >
                      <input
                        type="text"
                        name="website_hp"
                        tabIndex={-1}
                        autoComplete="off"
                        className="hidden"
                        aria-hidden="true"
                      />
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        {(
                          [
                            ['fullname', 'Họ và tên', 'Nguyễn Văn A', 'text'],
                            ['email', 'Email', 'email@company.vn', 'email'],
                            ['phone', 'Số điện thoại', '0900 000 000', 'tel'],
                          ] as const
                        ).map(([key, label, placeholder, type]) => (
                          <div key={key}>
                            <label
                              className="mb-1.5 block text-xs font-medium"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              {label}
                              {(key === 'fullname' || key === 'email' || key === 'phone') && (
                                <span className="text-red-500"> *</span>
                              )}
                            </label>
                            <input
                              name={key}
                              type={type}
                              value={recruitment[key]}
                              onChange={(event) => setRecruitmentField(key, event.target.value)}
                              placeholder={placeholder}
                              className={inputClass(key as keyof FormDetailFormErrors)}
                              style={{
                                background: 'var(--surface)',
                                color: 'var(--text)',
                                borderColor: recruitmentErrors[key] ? undefined : 'var(--border)',
                              }}
                            />
                            {recruitmentErrors[key] && (
                              <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                                <AlertCircle size={11} />
                                {recruitmentErrors[key]}
                              </p>
                            )}
                          </div>
                        ))}
                        <div>
                          <label
                            className="mb-1.5 block text-xs font-medium"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            Vị trí ứng tuyển <span className="text-red-500">*</span>
                          </label>
                          <select
                            name="position"
                            value={recruitment.position}
                            onChange={(event) =>
                              setRecruitmentField('position', event.target.value)
                            }
                            className={inputClass('formCategoryId')}
                            style={{
                              background: 'var(--surface)',
                              color: 'var(--text)',
                              borderColor: recruitmentErrors.position ? undefined : 'var(--border)',
                            }}
                          >
                            <option value="">-- Chọn vị trí --</option>
                            {(jobCategories.length
                              ? jobCategories.map((item) => item.categoryName)
                              : [
                                  'Frontend Developer',
                                  'Backend Developer',
                                  'Digital Marketing',
                                  'UI/UX Designer',
                                  'Tester/QA',
                                  'Khác',
                                ]
                            ).map((position) => (
                              <option key={position} value={position}>
                                {position}
                              </option>
                            ))}
                          </select>
                          {recruitmentErrors.position && (
                            <p className="mt-1 text-xs text-red-500">
                              {recruitmentErrors.position}
                            </p>
                          )}
                        </div>
                        <div>
                          <label
                            className="mb-1.5 block text-xs font-medium"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            Portfolio / LinkedIn / GitHub
                          </label>
                          <input
                            name="portfolio"
                            type="url"
                            value={recruitment.portfolio}
                            onChange={(event) =>
                              setRecruitmentField('portfolio', event.target.value)
                            }
                            placeholder="https://..."
                            className={inputClass('company')}
                            style={{
                              background: 'var(--surface)',
                              color: 'var(--text)',
                              borderColor: 'var(--border)',
                            }}
                          />
                        </div>
                        <div>
                          <label
                            className="mb-1.5 block text-xs font-medium"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            Mức lương mong muốn
                          </label>
                          <input
                            name="salary"
                            value={recruitment.salary}
                            onChange={(event) => setRecruitmentField('salary', event.target.value)}
                            placeholder="15 - 20 triệu hoặc Thỏa thuận"
                            className={inputClass('company')}
                            style={{
                              background: 'var(--surface)',
                              color: 'var(--text)',
                              borderColor: 'var(--border)',
                            }}
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          className="mb-1.5 block text-xs font-medium"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          Tải CV (PDF - tối đa 5MB) <span className="text-red-500">*</span>
                        </label>
                        <label
                          className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-6 text-center"
                          style={{
                            borderColor: recruitmentErrors.cv ? 'var(--error)' : 'var(--border)',
                            background: 'var(--surface-secondary)',
                          }}
                          onDrop={(event) => {
                            event.preventDefault();
                            selectCvFile(event.dataTransfer.files?.[0]);
                          }}
                          onDragOver={(event) => event.preventDefault()}
                        >
                          <input
                            ref={cvInputRef}
                            name="cv"
                            type="file"
                            accept=".pdf,application/pdf"
                            className="hidden"
                            onChange={(event) =>
                              selectCvFile(event.target.files?.[0], event.currentTarget)
                            }
                          />
                          {cvFile ? (
                            <>
                              <FileText size={24} style={{ color: 'var(--primary)' }} />
                              <span
                                className="mt-2 text-sm font-medium"
                                style={{ color: 'var(--text)' }}
                              >
                                {cvFile.name}
                              </span>
                            </>
                          ) : (
                            <>
                              <UploadCloud size={24} style={{ color: 'var(--primary)' }} />
                              <span
                                className="mt-2 text-sm"
                                style={{ color: 'var(--text-secondary)' }}
                              >
                                Kéo thả hoặc nhấn để chọn file PDF
                              </span>
                            </>
                          )}
                        </label>
                        {recruitmentErrors.cv && (
                          <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
                            <AlertCircle size={11} />
                            {recruitmentErrors.cv}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          className="mb-1.5 block text-xs font-medium"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          Giới thiệu ngắn / Ghi chú
                        </label>
                        <textarea
                          name="note"
                          rows={4}
                          value={recruitment.note}
                          onChange={(event) => setRecruitmentField('note', event.target.value)}
                          placeholder="Chia sẻ ngắn gọn kinh nghiệm và lý do ứng tuyển..."
                          className={`${inputClass('message')} resize-none`}
                          style={{
                            background: 'var(--surface)',
                            color: 'var(--text)',
                            borderColor: 'var(--border)',
                          }}
                        />
                      </div>

                      <label
                        className="flex items-start gap-2 text-xs"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <input
                          name="consent"
                          type="checkbox"
                          checked={recruitment.consent}
                          onChange={(event) => setRecruitmentField('consent', event.target.checked)}
                          className="mt-0.5 cursor-pointer"
                        />
                        <span>
                          Tôi đồng ý với{' '}
                          <button
                            type="button"
                            onClick={(event) => {
                              event.preventDefault();
                              event.stopPropagation();
                              setShowPrivacyModal(true);
                            }}
                            className="text-[var(--primary)] hover:underline"
                            style={{ color: 'var(--primary)' }}
                          >
                            Chính sách bảo mật
                          </button>{' '}
                          và cho công ty xử lý thông tin cá nhân phục vụ tuyển dụng.
                        </span>
                      </label>
                      {recruitmentErrors.consent && (
                        <p className="-mt-3 text-xs text-red-500">{recruitmentErrors.consent}</p>
                      )}

                      <button
                        type="submit"
                        disabled={loading}
                        className="flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold shadow-md disabled:cursor-not-allowed disabled:opacity-70"
                        style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}
                      >
                        {loading ? (
                          <>
                            <Loader2 size={16} className="animate-spin" />
                            Đang gửi hồ sơ...
                          </>
                        ) : (
                          <>
                            <Send size={16} />
                            Gửi hồ sơ
                          </>
                        )}
                      </button>
                    </form>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {showPrivacyModal && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onMouseDown={() => setShowPrivacyModal(false)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="privacy-modal-title"
            className="w-full max-w-4xl overflow-hidden rounded-2xl border shadow-2xl"
            style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <header
              className="flex items-center justify-between border-b px-5 py-4"
              style={{ borderColor: 'var(--border)' }}
            >
              <h2
                id="privacy-modal-title"
                className="font-display text-lg font-bold"
                style={{ color: 'var(--text)' }}
              >
                Chính sách bảo mật
              </h2>
              <button
                type="button"
                onClick={() => setShowPrivacyModal(false)}
                className="rounded-lg p-2 transition-colors hover:bg-[var(--hover)]"
                style={{ color: 'var(--text-secondary)' }}
                aria-label="Đóng chính sách bảo mật"
              >
                <X size={18} />
              </button>
            </header>
            <div className="max-h-[75vh] overflow-y-auto">
              <SecurityPolicy />
            </div>
            <footer
              className="flex justify-end border-t px-5 py-3"
              style={{ borderColor: 'var(--border)', background: 'var(--surface-secondary)' }}
            >
              <button
                type="button"
                onClick={() => setShowPrivacyModal(false)}
                className="rounded-xl px-4 py-2 text-sm font-semibold"
                style={{ background: 'var(--primary)', color: 'var(--primary-foreground)' }}
              >
                Đóng
              </button>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
}
