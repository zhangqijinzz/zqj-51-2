import { useState, useMemo } from 'react';
import { X, Plus, Edit2, Trash2, Package, AlertCircle, CheckCircle } from 'lucide-react';
import { useAppStore, isPresetProduct } from '@/store/useAppStore';
import type { Product } from '@/types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

interface FormErrors {
  name?: string;
  emoji?: string;
  category?: string;
  cost?: string;
  price?: string;
  stock?: string;
}

const emojiOptions = [
  '🍔', '🍟', '🌭', '🍕', '🥪', '🌮', '🍜', '🍡', '🍢', '🍧',
  '🍨', '🧁', '🍰', '🍭', '🍬', '🍫', '🥤', '🧋', '☕', '🍵',
  '🧃', '🥛', '🍶', '🍷', '🎁', '🎈', '🎀', '✨', '💡', '🔑',
  '📿', '🫧', '👜', '📱', '🪴', '🧼', '📮', '🌸', '🌺', '🌻',
  '🐶', '🐱', '🦊', '🐰', '🐻', '🧸', '🎨', '🎭', '🎪', '🎯',
];

const categoryOptions = ['小吃', '饮品', '甜品', '饰品', '玩具', '文创', '日用品', '绿植', '其他'];

function generateProductId() {
  return `custom-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export default function ProductManager({ isOpen, onClose }: Props) {
  const { products, addProduct, updateProduct, removeProduct } = useAppStore();
  const [activeTab, setActiveTab] = useState<'preset' | 'custom'>('custom');
  const [isEditing, setIsEditing] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const [formData, setFormData] = useState<Omit<Product, 'id' | 'isPreset'>>({
    name: '',
    emoji: '🍔',
    category: '小吃',
    cost: 0,
    price: 0,
    stock: 0,
    tags: [],
  });

  const [errors, setErrors] = useState<FormErrors>({});

  const isEditingPreset = isEditing && editingProduct && isPresetProduct(editingProduct);

  const filteredProducts = useMemo(() => {
    if (activeTab === 'preset') {
      return products.filter((p) => isPresetProduct(p));
    }
    return products.filter((p) => !isPresetProduct(p));
  }, [products, activeTab]);

  const resetForm = () => {
    setFormData({
      name: '',
      emoji: '🍔',
      category: '小吃',
      cost: 0,
      price: 0,
      stock: 0,
      tags: [],
    });
    setErrors({});
    setIsEditing(false);
    setEditingProduct(null);
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = '请输入商品名称';
    } else if (formData.name.length > 20) {
      newErrors.name = '商品名称不能超过20个字符';
    }

    if (!formData.emoji) {
      newErrors.emoji = '请选择商品图标';
    }

    if (!formData.category) {
      newErrors.category = '请选择商品分类';
    }

    if (formData.cost < 0) {
      newErrors.cost = '成本价不能为负数';
    } else if (formData.cost === 0 && !isEditing) {
      newErrors.cost = '请输入成本价';
    }

    if (formData.price <= 0) {
      newErrors.price = '售价必须大于0';
    } else if (formData.price < formData.cost) {
      newErrors.price = '售价不能低于成本价';
    }

    if (formData.stock < 0) {
      newErrors.stock = '库存不能为负数';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (!validateForm()) return;

    if (isEditing && editingProduct) {
      const updates: Partial<Product> = isEditingPreset
        ? { price: formData.price, stock: formData.stock }
        : { ...formData };
      updateProduct(editingProduct.id, updates);
    } else {
      const newProduct: Product = {
        ...formData,
        id: generateProductId(),
        isPreset: false,
      };
      addProduct(newProduct);
    }

    resetForm();
    setActiveTab('custom');
  };

  const handleEdit = (product: Product) => {
    setIsEditing(true);
    setEditingProduct(product);
    setFormData({
      name: product.name,
      emoji: product.emoji,
      category: product.category,
      cost: product.cost,
      price: product.price,
      stock: product.stock,
      tags: [...product.tags],
    });
    setErrors({});
  };

  const handleDelete = (product: Product) => {
    if (isPresetProduct(product)) {
      alert('预设商品不能删除');
      return;
    }
    if (confirm(`确定要删除商品「${product.name}」吗？画布上已放置的该商品卡片也会被移除。`)) {
      const success = removeProduct(product.id);
      if (!success) {
        alert('删除失败，预设商品不能删除');
      }
    }
  };

  const handleAddNew = () => {
    resetForm();
    setActiveTab('custom');
  };

  const handleInputChange = (field: keyof typeof formData, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-[900px] max-h-[85vh] overflow-hidden flex flex-col">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gradient-to-r from-orange-500 to-pink-500">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
              <Package className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">商品管理</h2>
              <p className="text-xs text-white/80">管理你的商品库，新增或编辑自有商品</p>
            </div>
          </div>
          <button
            onClick={() => {
              onClose();
              resetForm();
            }}
            className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden">
          <div className="w-[360px] border-r border-gray-100 flex flex-col">
            <div className="p-4 border-b border-gray-100">
              <div className="flex gap-2 mb-4">
                <button
                  onClick={() => {
                    setActiveTab('preset');
                    resetForm();
                  }}
                  className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all ${
                    activeTab === 'preset'
                      ? 'bg-orange-500 text-white shadow-md'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  预设商品 ({products.filter((p) => isPresetProduct(p)).length})
                </button>
                <button
                  onClick={() => {
                    setActiveTab('custom');
                    resetForm();
                  }}
                  className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all ${
                    activeTab === 'custom'
                      ? 'bg-orange-500 text-white shadow-md'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  自有商品 ({products.filter((p) => !isPresetProduct(p)).length})
                </button>
              </div>
              <button
                onClick={handleAddNew}
                className="w-full py-2.5 px-4 rounded-lg bg-gradient-to-r from-orange-500 to-pink-500 text-white text-sm font-medium hover:shadow-lg transition-all flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" />
                新增自有商品
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {filteredProducts.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                  <p className="text-4xl mb-3">{activeTab === 'preset' ? '📦' : '🎁'}</p>
                  <p className="text-sm">
                    {activeTab === 'preset' ? '暂无预设商品' : '暂无自有商品，点击上方按钮添加'}
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredProducts.map((product) => (
                    <div
                      key={product.id}
                      className={`group p-3 rounded-xl border-2 transition-all cursor-pointer ${
                        editingProduct?.id === product.id
                          ? 'border-orange-400 bg-orange-50'
                          : 'border-gray-100 hover:border-orange-200 hover:bg-orange-50/50'
                      }`}
                      onClick={() => handleEdit(product)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <span className="text-3xl">{product.emoji}</span>
                          <div>
                            <p className="font-medium text-gray-800 text-sm">{product.name}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full">
                                {product.category}
                              </span>
                              {isPresetProduct(product) && (
                                <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">
                                  预设
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEdit(product);
                            }}
                            className="w-7 h-7 rounded-lg bg-blue-50 text-blue-500 hover:bg-blue-100 flex items-center justify-center transition-colors"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          {!isPresetProduct(product) && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDelete(product);
                              }}
                              className="w-7 h-7 rounded-lg bg-red-50 text-red-500 hover:bg-red-100 flex items-center justify-center transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center justify-between mt-2 text-xs">
                        <span className="text-gray-500">成本 ¥{product.cost.toFixed(2)}</span>
                        <span className="font-bold text-orange-500">售价 ¥{product.price.toFixed(2)}</span>
                        <span className="text-gray-500">库存 {product.stock}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex-1 bg-gray-50 p-6 overflow-y-auto">
            <div className="bg-white rounded-xl border border-gray-100 p-6">
              <h3 className="font-bold text-gray-800 mb-6 flex items-center gap-2">
                {isEditing ? (
                  <>
                    <Edit2 className="w-4 h-4 text-blue-500" />
                    {isEditingPreset ? '编辑预设商品' : '编辑自有商品'}
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4 text-green-500" />
                    新增自有商品
                  </>
                )}
              </h3>

              {isEditingPreset && (
                <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-amber-800">预设商品限制</p>
                    <p className="text-xs text-amber-600 mt-1">
                      预设商品仅允许修改售价和库存，其他信息不可编辑。如需自定义请新增自有商品。
                    </p>
                  </div>
                </div>
              )}

              <div className="space-y-5">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-2">
                    商品图标
                  </label>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => !isEditingPreset && setShowEmojiPicker(!showEmojiPicker)}
                      disabled={isEditingPreset}
                      className={`w-16 h-16 rounded-xl border-2 flex items-center justify-center text-3xl transition-all ${
                        isEditingPreset
                          ? 'border-gray-200 bg-gray-50 cursor-not-allowed'
                          : 'border-gray-200 hover:border-orange-400 hover:bg-orange-50'
                      } ${errors.emoji ? 'border-red-400 bg-red-50' : ''}`}
                    >
                      {formData.emoji}
                    </button>
                    {showEmojiPicker && !isEditingPreset && (
                      <div className="absolute top-full left-0 mt-2 p-3 bg-white rounded-xl border border-gray-200 shadow-xl z-10 grid grid-cols-10 gap-1 w-[320px]">
                        {emojiOptions.map((emoji) => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => {
                              handleInputChange('emoji', emoji);
                              setShowEmojiPicker(false);
                            }}
                            className="w-7 h-7 rounded-lg hover:bg-orange-100 flex items-center justify-center text-xl transition-colors"
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    )}
                    {errors.emoji && (
                      <p className="mt-1 text-xs text-red-500 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        {errors.emoji}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-2">
                    商品名称 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    disabled={isEditingPreset}
                    placeholder="请输入商品名称"
                    maxLength={20}
                    className={`w-full px-4 py-2.5 rounded-lg border text-sm transition-all ${
                      isEditingPreset
                        ? 'border-gray-200 bg-gray-50 text-gray-400 cursor-not-allowed'
                        : 'border-gray-200 focus:ring-2 focus:ring-orange-400 focus:border-transparent'
                    } ${errors.name ? 'border-red-400 bg-red-50' : ''}`}
                  />
                  {errors.name && (
                    <p className="mt-1 text-xs text-red-500 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {errors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-2">
                    商品分类 <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-5 gap-2">
                    {categoryOptions.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => !isEditingPreset && handleInputChange('category', cat)}
                        disabled={isEditingPreset}
                        className={`py-2 px-2 rounded-lg text-xs font-medium transition-all ${
                          isEditingPreset
                            ? formData.category === cat
                              ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                              : 'bg-gray-100 text-gray-300 cursor-not-allowed'
                            : formData.category === cat
                            ? 'bg-orange-500 text-white shadow-md'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                  {errors.category && (
                    <p className="mt-1 text-xs text-red-500 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {errors.category}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-2">
                      成本价 (¥) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.cost}
                      onChange={(e) => handleInputChange('cost', parseFloat(e.target.value) || 0)}
                      disabled={isEditingPreset}
                      className={`w-full px-4 py-2.5 rounded-lg border text-sm transition-all ${
                        isEditingPreset
                          ? 'border-gray-200 bg-gray-50 text-gray-400 cursor-not-allowed'
                          : 'border-gray-200 focus:ring-2 focus:ring-orange-400 focus:border-transparent'
                      } ${errors.cost ? 'border-red-400 bg-red-50' : ''}`}
                    />
                    {errors.cost && (
                      <p className="mt-1 text-xs text-red-500 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        {errors.cost}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-2">
                      售价 (¥) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.price}
                      onChange={(e) => handleInputChange('price', parseFloat(e.target.value) || 0)}
                      className={`w-full px-4 py-2.5 rounded-lg border text-sm transition-all ${
                        'border-gray-200 focus:ring-2 focus:ring-orange-400 focus:border-transparent'
                      } ${errors.price ? 'border-red-400 bg-red-50' : ''}`}
                    />
                    {errors.price && (
                      <p className="mt-1 text-xs text-red-500 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        {errors.price}
                      </p>
                    )}
                    {!errors.price && formData.price > 0 && formData.cost >= 0 && (
                      <p className="mt-1 text-xs text-green-500 flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" />
                        单件利润 ¥{(formData.price - formData.cost).toFixed(2)}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-2">
                      库存 (件) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="1"
                      min="0"
                      value={formData.stock}
                      onChange={(e) => handleInputChange('stock', parseInt(e.target.value) || 0)}
                      className={`w-full px-4 py-2.5 rounded-lg border text-sm transition-all ${
                        'border-gray-200 focus:ring-2 focus:ring-orange-400 focus:border-transparent'
                      } ${errors.stock ? 'border-red-400 bg-red-50' : ''}`}
                    />
                    {errors.stock && (
                      <p className="mt-1 text-xs text-red-500 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        {errors.stock}
                      </p>
                    )}
                  </div>
                </div>

                {!isEditingPreset && (
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-2">
                      商品标签（可选，用逗号分隔）
                    </label>
                    <input
                      type="text"
                      value={formData.tags.join(', ')}
                      onChange={(e) => {
                        const tags = e.target.value
                          .split(',')
                          .map((t) => t.trim())
                          .filter((t) => t.length > 0);
                        setFormData((prev) => ({ ...prev, tags }));
                      }}
                      placeholder="例如：热食, 高性价比, 网红"
                      className="w-full px-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:ring-2 focus:ring-orange-400 focus:border-transparent"
                    />
                    {formData.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {formData.tags.map((tag, idx) => (
                          <span
                            key={idx}
                            className="text-xs bg-orange-50 text-orange-600 px-2 py-0.5 rounded-full"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-8 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-5 py-2.5 rounded-lg border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50 transition-colors"
                >
                  重置
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="px-6 py-2.5 rounded-lg bg-gradient-to-r from-orange-500 to-pink-500 text-white text-sm font-medium hover:shadow-lg transition-all flex items-center gap-2"
                >
                  {isEditing ? (
                    <>
                      <CheckCircle className="w-4 h-4" />
                      保存修改
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      添加商品
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
