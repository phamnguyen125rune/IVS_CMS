'use client';

import { useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';

import '@/features/admin/collaborators/styles/Collaborator.css';

import { ConfirmDialog, useToast } from '@/components/ui';
import type { Collaborator, CollaboratorForm, Media } from '@/types/collaborator.type';

import { initialForm } from '@/types/collaborator.type';

import CollaboratorTable from './components/CollaboratorTable';
import CollaboratorPreview from './components/CollaboratorPreview';
import CollaboratorModal from './components/CollaboratorModal';
import CollaboratorMediaModal from './components/CollaboratorMediaModal';

export default function Collaborator() {
  const toast = useToast();

  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [form, setForm] = useState<CollaboratorForm>(initialForm);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [showModal, setShowModal] = useState(false);
  const [showMediaModal, setShowMediaModal] = useState(false);

  const [columnsPerRow, setColumnsPerRow] = useState(4);
  const [loading, setLoading] = useState(false);

  const [mediaLoading, setMediaLoading] = useState(false);
  const [mediaList, setMediaList] = useState<Media[]>([]);
  const [mediaKeyword, setMediaKeyword] = useState('');
  const [mediaPage, setMediaPage] = useState(1);
  const [mediaPageSize, setMediaPageSize] = useState(5);
  const [mediaTotal, setMediaTotal] = useState(0);
  const [mediaTotalPages, setMediaTotalPages] = useState(1);

  const [draggedId, setDraggedId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Collaborator | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const mediaPageSizeOptions = [5, 10, 20, 50, 100];

  const fetchCollaborators = async () => {
    try {
      const response = await fetch('/api/v1/collaborator');

      if (!response.ok) {
        throw new Error('Không thể lấy danh sách đối tác');
      }

      const result = await response.json();

      setCollaborators(result.data ?? result);
    } catch (error) {
      console.error(error);
    }
  };

  const loadCollaborators = async () => {
    try {
      setLoading(true);
      await fetchCollaborators();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCollaborators();
  }, []);

  // Load Media theo tìm kiếm và phân trang
  useEffect(() => {
    if (!showMediaModal) return;

    let cancelled = false;

    const timer = setTimeout(async () => {
      try {
        setMediaLoading(true);

        const query = new URLSearchParams({
          fileType: 'image',
          keyword: mediaKeyword.trim(),
          page: String(mediaPage),
          size: String(mediaPageSize),
        });

        const response = await fetch(`/api/v1/media?${query.toString()}`);

        if (!response.ok) {
          throw new Error('Không thể lấy danh sách media');
        }

        const result = await response.json();

        if (cancelled) return;

        const items = Array.isArray(result.result)
          ? result.result
          : Array.isArray(result.data)
            ? result.data
            : [];

        const total = result.meta?.total ?? items.length;
        const totalPages = result.meta?.pages ?? Math.max(1, Math.ceil(total / mediaPageSize));

        setMediaList(items);
        setMediaTotal(total);
        setMediaTotalPages(totalPages);
      } catch (error) {
        if (cancelled) return;

        console.error(error);
        setMediaList([]);
        setMediaTotal(0);
        setMediaTotalPages(1);

        toast.error('Không thể tải danh sách Media');
      } finally {
        if (!cancelled) {
          setMediaLoading(false);
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [showMediaModal, mediaKeyword, mediaPage, mediaPageSize, toast]);

  const openCreateModal = () => {
    setEditingId(null);

    setForm({
      collabName: '',
      description: '',
      position: collaborators.length + 1,
      companyImage: '',
    });

    setShowModal(true);
  };

  const openEditModal = (collaborator: Collaborator) => {
    setEditingId(collaborator.collabId);

    setForm({
      collabName: collaborator.collabName,
      description: collaborator.description ?? '',
      position: collaborator.position,
      companyImage: collaborator.companyImage,
    });

    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setForm(initialForm);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.warning('Vui lòng chọn file hình ảnh');
      e.target.value = '';
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.warning('Hình ảnh không được vượt quá 10MB');
      e.target.value = '';
      return;
    }

    try {
      setLoading(true);

      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/v1/media/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Upload ảnh thất bại');
      }

      const result = await response.json();
      const media = result.data ?? result;

      if (!media.filePath) {
        throw new Error('API Media không trả về filePath');
      }

      setForm((prev) => ({
        ...prev,
        companyImage: media.filePath,
      }));

      toast.success('Đã tải ảnh lên và chọn ảnh cho đối tác.');
    } catch (error) {
      console.error(error);
      toast.error('Upload ảnh thất bại');
    } finally {
      setLoading(false);
      e.target.value = '';
    }
  };

  const openMediaModal = () => {
    setMediaKeyword('');
    setMediaPage(1);
    setMediaPageSize(5);
    setShowMediaModal(true);
  };

  const selectMedia = (media: Media) => {
    setForm((prev) => ({
      ...prev,
      companyImage: media.filePath,
    }));

    setShowMediaModal(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.companyImage) {
      toast.warning('Vui lòng chọn hình ảnh');
      return;
    }

    try {
      setLoading(true);

      const url = editingId ? `/api/v1/collaborator/${editingId}` : '/api/v1/collaborator';

      const currentCollaborator = editingId
        ? collaborators.find((item) => item.collabId === editingId)
        : null;

      const response = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          collabName: form.collabName,
          description: form.description,
          position: editingId ? form.position : collaborators.length + 1,
          companyImage: form.companyImage,
          visible: editingId ? (currentCollaborator?.visible ?? true) : true,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Collaborator API error:', errorText);
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      toast.success(editingId ? 'Đã cập nhật đối tác.' : 'Đã thêm đối tác.');

      closeModal();
      await loadCollaborators();
    } catch (error) {
      console.error(error);
      toast.error('Không thể lưu đối tác.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    const collaborator = collaborators.find((item) => item.collabId === id);

    if (collaborator) {
      setDeleteTarget(collaborator);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    try {
      setLoading(true);

      const response = await fetch(`/api/v1/collaborator/${deleteTarget.collabId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Xóa collaborator thất bại');
      }

      await loadCollaborators();

      toast.success(`Đã xóa đối tác “${deleteTarget.collabName}”.`);
      setDeleteTarget(null);
    } catch (error) {
      console.error(error);
      toast.error('Xóa đối tác thất bại');
    } finally {
      setLoading(false);
      setDeleteTarget(null);
    }
  };

  const handleToggleVisible = async (collaborator: Collaborator) => {
    try {
      setLoading(true);

      const response = await fetch(`/api/v1/collaborator/${collaborator.collabId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          collabName: collaborator.collabName,
          description: collaborator.description ?? '',
          position: collaborator.position,
          companyImage: collaborator.companyImage,
          visible: !collaborator.visible,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Collaborator API error:', errorText);
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      await loadCollaborators();

      toast.success(
        collaborator.visible
          ? `Đã ẩn đối tác “${collaborator.collabName}”.`
          : `Đã hiển thị đối tác “${collaborator.collabName}”.`
      );
    } catch (error) {
      console.error('Toggle visible error:', error);
      toast.error('Không thể thay đổi trạng thái hiển thị');
    } finally {
      setLoading(false);
    }
  };

  const handleDragStart = (e: React.DragEvent<HTMLTableRowElement>, id: number) => {
    setDraggedId(id);

    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(id));
  };

  const handleDragOver = (e: React.DragEvent<HTMLTableRowElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = async (e: React.DragEvent<HTMLTableRowElement>, targetId: number) => {
    e.preventDefault();

    if (draggedId === null || draggedId === targetId) {
      setDraggedId(null);
      return;
    }

    const oldIndex = collaborators.findIndex((item) => item.collabId === draggedId);

    const newIndex = collaborators.findIndex((item) => item.collabId === targetId);

    if (oldIndex === -1 || newIndex === -1) {
      setDraggedId(null);
      return;
    }

    const newList = [...collaborators];
    const [draggedItem] = newList.splice(oldIndex, 1);

    newList.splice(newIndex, 0, draggedItem);

    const updatedList = newList.map((item, index) => ({
      ...item,
      position: index + 1,
    }));

    setCollaborators(updatedList);
    setDraggedId(null);

    try {
      await Promise.all(
        updatedList.map((item) =>
          fetch(`/api/v1/collaborator/${item.collabId}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              collabName: item.collabName,
              description: item.description ?? '',
              position: item.position,
              companyImage: item.companyImage,
              visible: item.visible,
            }),
          }).then((response) => {
            if (!response.ok) {
              throw new Error(`Không thể cập nhật vị trí ${item.collabName}`);
            }
          })
        )
      );

      toast.success('Đã cập nhật thứ tự đối tác.');
    } catch (error) {
      console.error(error);
      toast.error('Không thể lưu thứ tự đối tác');
      await loadCollaborators();
    }
  };

  const handleDragEnd = () => {
    setDraggedId(null);
  };

  return (
    <div className="collaborator-page" style={{ color: 'var(--text)' }}>
      <div className="collaborator-header">
        <div>
          <h1 style={{ color: 'var(--text)' }}>Quản lý Đối tác</h1>

          <p style={{ color: 'var(--text-secondary)' }}>
            Quản lý danh sách đối tác và cộng tác viên
          </p>
        </div>

        <div className="collaborator-header-actions">
          <button type="button" className="btn-primary" onClick={openCreateModal}>
            <Plus size={18} />
            Thêm đối tác
          </button>
        </div>
      </div>

      <div className="collaborator-workspace with-preview">
        <div className="collaborator-list-panel">
          <CollaboratorTable
            collaborators={collaborators}
            loading={loading}
            draggedId={draggedId}
            onEdit={openEditModal}
            onDelete={handleDelete}
            onToggleVisible={handleToggleVisible}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onDragEnd={handleDragEnd}
          />
        </div>

        <div className="collaborator-preview-panel">
          <CollaboratorPreview
            collaborators={collaborators}
            columnsPerRow={columnsPerRow}
            onColumnsChange={setColumnsPerRow}
          />
        </div>
      </div>

      {showModal && (
        <CollaboratorModal
          form={form}
          editingId={editingId}
          loading={loading}
          fileInputRef={fileInputRef}
          onChange={setForm}
          onClose={closeModal}
          onSubmit={handleSubmit}
          onFileSelect={handleFileSelect}
          onOpenMedia={openMediaModal}
        />
      )}

      {showMediaModal && (
        <CollaboratorMediaModal
          mediaList={mediaList}
          loading={mediaLoading}
          keyword={mediaKeyword}
          page={mediaPage}
          pageSize={mediaPageSize}
          pageSizeOptions={mediaPageSizeOptions}
          total={mediaTotal}
          totalPages={mediaTotalPages}
          onKeywordChange={(value) => {
            setMediaKeyword(value);
            setMediaPage(1);
          }}
          onPageChange={setMediaPage}
          onPageSizeChange={(value) => {
            setMediaPageSize(value);
            setMediaPage(1);
          }}
          onClose={() => setShowMediaModal(false)}
          onSelect={selectMedia}
        />
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Xóa đối tác?"
        message={
          deleteTarget ? `Bạn có chắc muốn xóa đối tác “${deleteTarget.collabName}” không?` : ''
        }
        confirmText={loading ? 'Đang xóa...' : 'Đồng ý'}
        cancelText="Hủy bỏ"
        danger
        loading={loading}
      />
    </div>
  );
}
