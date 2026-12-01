import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { useAuth } from '@/context/AuthContext';
import {
  createProductInFirestore,
  subscribeCategories,
} from '@/services/adminFirestore';
import { uploadAdminAsset } from '@/services/adminStorage';
import type { AdminCategoryRecord } from '@/types/admin';

interface CategoryPreset {
  subcategories: string[];
  attributes: {
    size?: string[];
    color?: string[];
    material?: string[];
  };
}

const DEFAULT_COLORS = [
  'Black',
  'White',
  'Navy Blue',
  'Grey',
  'Green',
  'Red',
  'Beige',
  'Brown',
  'Multi-Color',
];

const CATEGORY_PRESETS: Record<string, CategoryPreset> = {
  fashion: {
    subcategories: [
      'T-Shirts & Polos',
      'Casual Shirts',
      'Jeans & Trousers',
      'Dresses & Kurtas',
      'Hoodies & Jackets',
      'Activewear',
    ],
    attributes: {
      size: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Free Size'],
      color: DEFAULT_COLORS,
      material: [
        '100% Cotton',
        'Cotton Blend',
        'Polyester',
        'Denim',
        'Linen',
        'Rayon',
        'Wool Blend',
      ],
    },
  },
  footwear: {
    subcategories: [
      'Running Shoes',
      'Casual Sneakers',
      'Formal Shoes',
      'Sandals & Slippers',
      'Boots',
    ],
    attributes: {
      size: ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11'],
      color: ['Black', 'White', 'Navy Blue', 'Brown', 'Grey', 'Tan', 'Olive'],
      material: ['Breathable Mesh', 'Genuine Leather', 'Synthetic', 'Canvas', 'EVA / Rubber'],
    },
  },
  electronics: {
    subcategories: [
      'Wireless Audio & Earbuds',
      'Smartphones & Tablets',
      'Laptops & Accessories',
      'Power Banks & Chargers',
      'Smart Speakers & Home Tech',
    ],
    attributes: {
      size: ['Standard', 'Compact', '64 GB', '128 GB', '256 GB', '512 GB'],
      color: ['Black', 'White', 'Silver', 'Space Grey', 'Midnight Blue'],
      material: ['Aluminum', 'ABS Plastic', 'Polycarbonate', 'Metal & Glass'],
    },
  },
  watches: {
    subcategories: [
      'Smart Watches',
      'Analog Watches',
      'Digital Watches',
      'Chronograph Watches',
      'Watch Straps & Accessories',
    ],
    attributes: {
      size: ['38 mm', '40 mm', '42 mm', '44 mm', '46 mm', 'One Size'],
      color: ['Black', 'Silver', 'Gold', 'Rose Gold', 'Navy Blue', 'Brown'],
      material: ['Stainless Steel', 'Silicone', 'Leather', 'Titanium', 'Metal Alloy'],
    },
  },
  'home-living': {
    subcategories: [
      'Home Decor & Lamps',
      'Bedsheets & Cushions',
      'Storage & Organizers',
      'Curtains & Carpets',
      'Wall Art & Mirrors',
    ],
    attributes: {
      size: ['Small', 'Medium', 'Large', 'Single', 'Queen', 'King'],
      color: ['White', 'Warm Beige', 'Grey', 'Walnut Brown', 'Sage Green', 'Black'],
      material: ['Solid Wood', 'Cotton', 'Stainless Steel', 'Ceramic', 'Bamboo', 'Glass'],
    },
  },
  'kitchen-dining': {
    subcategories: [
      'Cookware & Pans',
      'Dinnerware & Mugs',
      'Kitchen Appliances',
      'Food Storage Containers',
      'Cutlery & Utensils',
    ],
    attributes: {
      size: ['250 ml', '500 ml', '1 Litre', '2 Litre', 'Set of 4', 'Set of 6', 'Standard'],
      color: ['Silver', 'Black', 'Copper', 'White', 'Matte Grey'],
      material: [
        'Stainless Steel',
        'Ceramic',
        'Borosilicate Glass',
        'Cast Iron',
        'Silicone',
        'BPA-Free Plastic',
      ],
    },
  },
  beauty: {
    subcategories: [
      'Skincare',
      'Haircare',
      'Makeup & Cosmetics',
      'Fragrances & Perfumes',
      'Personal Grooming',
    ],
    attributes: {
      size: ['30 ml', '50 ml', '100 ml', '200 ml', 'Pack of 1', 'Gift Set'],
      color: ['Natural', 'Ivory', 'Warm Beige', 'Rose Pink', 'Clear', 'No Shade'],
    },
  },
  'bags-luggage': {
    subcategories: [
      'Backpacks',
      'Handbags & Totes',
      'Laptop Bags',
      'Travel & Duffle Bags',
      'Wallets & Pouches',
    ],
    attributes: {
      size: ['15 Litre', '22 Litre', '32 Litre', 'Cabin Size', 'Medium', 'One Size'],
      color: ['Black', 'Tan Brown', 'Navy Blue', 'Olive Green', 'Grey', 'Burgundy'],
      material: ['PU Leather', 'Genuine Leather', 'Water-Resistant Nylon', 'Canvas', 'Polyester'],
    },
  },
  sports: {
    subcategories: [
      'Fitness & Gym Gear',
      'Yoga & Exercise Mats',
      'Cricket & Badminton',
      'Cycling & Outdoor',
      'Sports Accessories',
    ],
    attributes: {
      size: ['S', 'M', 'L', 'XL', '6 mm', 'Standard'],
      color: ['Black', 'ZemiGo Green', 'Blue', 'Red', 'Grey'],
      material: ['TPE Foam', 'Neoprene', 'Carbon Steel', 'Polyester', 'Natural Rubber'],
    },
  },
  'toys-games': {
    subcategories: [
      'Educational & STEM Toys',
      'Board Games & Puzzles',
      'Action Figures & Collectibles',
      'Soft & Plush Toys',
      'Outdoor Play',
    ],
    attributes: {
      size: ['0–3 Years', '3–6 Years', '6–12 Years', 'Standard'],
      color: ['Multi-Color', 'Red', 'Blue', 'Yellow', 'Green'],
      material: ['Non-Toxic ABS', 'Natural Wood', 'Plush Cotton', 'Heavy Cardboard'],
    },
  },
  books: {
    subcategories: [
      'Fiction & Literature',
      'Business & Self-Help',
      'Academic & Exam Prep',
      "Children's Books",
      'Biographies',
    ],
    attributes: {
      material: ['Paperback', 'Hardcover', 'Spiral Bound', 'Collector Box Set'],
    },
  },
};

function resolveCategoryPreset(category: AdminCategoryRecord | undefined): CategoryPreset {
  if (!category) {
    return {
      subcategories: [],
      attributes: {
        size: ['XS', 'S', 'M', 'L', 'XL', 'Standard'],
        color: DEFAULT_COLORS,
        material: ['Cotton', 'Polyester', 'Metal', 'Plastic', 'Wood'],
      },
    };
  }

  const slugKey = category.slug.toLowerCase().replace(/^cat-/, '');
  const idKey = category.id.toLowerCase().replace(/^cat-/, '');
  const nameKey = category.name
    .toLowerCase()
    .replace(/&/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  const matched =
    CATEGORY_PRESETS[slugKey] ||
    CATEGORY_PRESETS[idKey] ||
    CATEGORY_PRESETS[nameKey] ||
    Object.entries(CATEGORY_PRESETS).find(([key]) =>
      nameKey.includes(key.split('-')[0])
    )?.[1];

  const firestoreSubcats =
    category.subcategories && category.subcategories.length > 0
      ? category.subcategories
      : null;

  if (matched) {
    return {
      subcategories: firestoreSubcats ?? matched.subcategories,
      attributes: matched.attributes,
    };
  }

  return {
    subcategories: firestoreSubcats ?? [
      `${category.name} Essentials`,
      `${category.name} Accessories`,
      'Featured Arrivals',
    ],
    attributes: {
      size: ['Small', 'Medium', 'Large', 'Standard'],
      color: DEFAULT_COLORS,
      material: ['Cotton', 'Plastic', 'Metal', 'Wood', 'Synthetic'],
    },
  };
}

const RETURN_POLICY_OPTIONS = [
  '7 Days Return',
  'No Return',
  '14 Days Return',
  '30 Days Return',
  '7 Days Replacement',
] as const;

const ALLOWED_IMAGE_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);
const ALLOWED_IMAGE_EXT = /\.(jpe?g|png|webp)$/i;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_PHOTOS = 5;

interface StagedPhoto {
  id: string;
  file: File;
  previewUrl: string;
}

export const AddProductPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [categories, setCategories] = useState<AdminCategoryRecord[]>([]);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);

  // 1. Basic Details
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [sku, setSku] = useState('');
  const [description, setDescription] = useState('');

  // 2. Category
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [subcategoryName, setSubcategoryName] = useState('');

  // 3. Product Attributes
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [material, setMaterial] = useState('');

  // 4. Pricing & Stock
  const [price, setPrice] = useState('');
  const [mrp, setMrp] = useState('');
  const [stockQuantity, setStockQuantity] = useState('');

  // 5. Return Policy
  const [returnPolicy, setReturnPolicy] = useState<string>('7 Days Return');

  // 6. Product Photos
  const [photos, setPhotos] = useState<StagedPhoto[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const photosRef = useRef<StagedPhoto[]>([]);
  photosRef.current = photos;

  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    return subscribeCategories(
      (list) => {
        setCategories(list.filter((c) => c.active));
        setCategoriesLoaded(true);
      },
      () => {
        setCategoriesLoaded(true);
      }
    );
  }, []);

  useEffect(() => {
    return () => {
      for (const item of photosRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === selectedCategoryId),
    [categories, selectedCategoryId]
  );

  const categoryPreset = useMemo(
    () => resolveCategoryPreset(selectedCategory),
    [selectedCategory]
  );

  const handleCategoryChange = (nextCategoryId: string) => {
    setSelectedCategoryId(nextCategoryId);
    setSubcategoryName('');
    setSize('');
    setColor('');
    setMaterial('');
    setErrorMessage(null);
  };

  const handleAddFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMessage(null);

    const nextEntries: StagedPhoto[] = [];
    const remainingSlots = MAX_PHOTOS - photos.length;

    if (remainingSlots <= 0) {
      setErrorMessage(`You can upload up to ${MAX_PHOTOS} product photos.`);
      return;
    }

    const incoming = Array.from(fileList);
    if (incoming.length > remainingSlots) {
      setErrorMessage(
        `Maximum ${MAX_PHOTOS} photos allowed per product. Only the first ${remainingSlots} file(s) were added.`
      );
    }

    for (const file of incoming.slice(0, remainingSlots)) {
      const hasAllowedMime = file.type
        ? ALLOWED_IMAGE_MIME.has(file.type.toLowerCase())
        : false;
      const hasAllowedExt = ALLOWED_IMAGE_EXT.test(file.name);

      if ((file.type && !hasAllowedMime) || (!file.type && !hasAllowedExt)) {
        setErrorMessage(
          `Unsupported format for "${file.name}". Only JPG, PNG, and WebP photos are allowed.`
        );
        continue;
      }
      if (file.size <= 0) {
        setErrorMessage(`File "${file.name}" is empty.`);
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        setErrorMessage(
          `"${file.name}" exceeds the 5 MB image upload limit. Please select a smaller photo.`
        );
        continue;
      }

      nextEntries.push({
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    if (nextEntries.length > 0) {
      setPhotos((prev) => [...prev, ...nextEntries]);
    }
  };

  const handleRemovePhoto = (photoId: string) => {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === photoId);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((p) => p.id !== photoId);
    });
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving) return;
    setErrorMessage(null);

    const cleanName = name.trim();
    const cleanDescription = description.trim();
    const numericPrice = Number(price);
    const hasMrp = mrp.trim() !== '';
    const numericMrp = hasMrp ? Number(mrp) : numericPrice;
    const numericStock = Number(stockQuantity);

    if (!cleanName) {
      setErrorMessage('Please enter the Product Name.');
      return;
    }
    if (!cleanDescription) {
      setErrorMessage('Please enter a Product Description.');
      return;
    }
    if (!selectedCategory) {
      setErrorMessage('Please select a Category.');
      return;
    }
    if (!subcategoryName.trim()) {
      setErrorMessage('Please select a Subcategory.');
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setErrorMessage('Selling Price must be greater than ₹0.');
      return;
    }
    if (hasMrp && (!Number.isFinite(numericMrp) || numericMrp < numericPrice)) {
      setErrorMessage('MRP must be greater than or equal to the Selling Price.');
      return;
    }
    if (
      stockQuantity.trim() === '' ||
      !Number.isInteger(numericStock) ||
      numericStock < 0
    ) {
      setErrorMessage('Stock Quantity must be a whole number (0 or greater).');
      return;
    }

    setSaving(true);
    try {
      const uploadedUrls: string[] = [];
      for (const staged of photos) {
        const uploadedUrl = await uploadAdminAsset('products', staged.file);
        uploadedUrls.push(uploadedUrl);
      }

      const inlineChars = uploadedUrls
        .filter((u) => u.startsWith('data:image/'))
        .reduce((sum, u) => sum + u.length, 0);
      if (inlineChars > 850_000) {
        throw new Error(
          'Uploaded photos exceed Firestore inline storage capacity (850 KB total). Remove a photo or upload smaller images.'
        );
      }

      const adminVendorId = user?.uid || 'vendor-zemigo';
      const adminVendorName = 'ZemiGo Official';

      await createProductInFirestore({
        name: cleanName,
        brand: brand.trim(),
        sku: sku.trim(),
        description: cleanDescription,
        categoryId: selectedCategory.id,
        categoryName: selectedCategory.name,
        subcategoryName: subcategoryName.trim(),
        size: size.trim() || undefined,
        color: color.trim() || undefined,
        material: material.trim() || undefined,
        vendorId: adminVendorId,
        vendorName: adminVendorName,
        createdBy: user?.uid ?? null,
        createdByEmail: user?.email ?? null,
        price: numericPrice,
        originalPrice: numericMrp,
        stockQuantity: numericStock,
        returnPolicy,
        imageUrls: uploadedUrls,
      });

      navigate('/products', {
        state: {
          createdProductName: cleanName,
        },
      });
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Failed to save product to Firestore.'
      );
    } finally {
      setSaving(false);
    }
  };

  const showSizeAttr = Boolean(categoryPreset.attributes.size?.length);
  const showColorAttr = Boolean(categoryPreset.attributes.color?.length);
  const showMaterialAttr = Boolean(categoryPreset.attributes.material?.length);
  const visibleAttrCount =
    Number(showSizeAttr) + Number(showColorAttr) + Number(showMaterialAttr);
  const attrGridColsClass =
    visibleAttrCount === 1
      ? 'grid-cols-1 md:max-w-md'
      : visibleAttrCount === 2
        ? 'grid-cols-1 md:grid-cols-2'
        : 'grid-cols-1 md:grid-cols-3';

  return (
    <div className="max-w-[960px] mx-auto pb-8">
      {/* Header matching reference */}
      <div className="mb-6 flex items-start gap-3">
        <Link
          to="/products"
          aria-label="Back to Products"
          className="mt-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#111827] hover:bg-white hover:shadow-sm transition-colors"
        >
          <svg
            className="w-5 h-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15 19l-7-7 7-7M19 12H8"
            />
          </svg>
        </Link>
        <div>
          <h1 className="text-[22px] sm:text-[24px] font-extrabold text-[#111827] tracking-tight leading-tight">
            Add Product
          </h1>
          <p className="text-[13.5px] text-[#6B7280] mt-0.5">
            Add a new product to your store.
          </p>
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-[13.5px] font-medium text-[#B91C1C]"
        >
          {errorMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {/* 1. Basic Details */}
        <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-card">
          <div className="flex items-center gap-2.5 mb-5">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#EAF7EF] text-[#16A34A]">
              <svg
                className="w-4.5 h-4.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 7.5l8 4.5 8-4.5M12 12v9"
                />
              </svg>
            </span>
            <h2 className="text-[16px] font-bold text-[#111827]">
              Basic Details
            </h2>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="product-name"
                className="block text-[13px] font-semibold text-[#111827] mb-1.5"
              >
                Product Name <span className="text-[#111827]">*</span>
              </label>
              <input
                id="product-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter product name"
                className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-[14px] text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#16A34A] focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="product-brand"
                  className="block text-[13px] font-semibold text-[#111827] mb-1.5"
                >
                  Brand (Optional)
                </label>
                <input
                  id="product-brand"
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="Enter brand"
                  className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-[14px] text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#16A34A] focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
                />
              </div>

              <div>
                <label
                  htmlFor="product-sku"
                  className="block text-[13px] font-semibold text-[#111827] mb-1.5"
                >
                  SKU (Optional)
                </label>
                <input
                  id="product-sku"
                  type="text"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="e.g. SKU-001"
                  className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-[14px] text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#16A34A] focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="product-description"
                className="block text-[13px] font-semibold text-[#111827] mb-1.5"
              >
                Product Description <span className="text-[#111827]">*</span>
              </label>
              <textarea
                id="product-description"
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter a short product description..."
                className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-[14px] text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#16A34A] focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
              />
            </div>
          </div>
        </section>

        {/* 2. Category */}
        <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-card">
          <div className="flex items-center gap-2.5 mb-5">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#EAF7EF] text-[#16A34A]">
              <svg
                className="w-4.5 h-4.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M7 7h.01M7 3h5c.5 0 1 .2 1.4.6l7 7a2 2 0 010 2.8l-7 7a2 2 0 01-2.8 0l-7-7A2 2 0 013 12V7a4 4 0 014-4z"
                />
              </svg>
            </span>
            <h2 className="text-[16px] font-bold text-[#111827]">Category</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="product-category"
                className="block text-[13px] font-semibold text-[#111827] mb-1.5"
              >
                Category <span className="text-[#111827]">*</span>
              </label>
              <select
                id="product-category"
                required
                value={selectedCategoryId}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-[14px] text-[#111827] focus:border-[#16A34A] focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
              >
                <option value="">
                  {categoriesLoaded ? 'Select category' : 'Loading categories...'}
                </option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="product-subcategory"
                className="block text-[13px] font-semibold text-[#111827] mb-1.5"
              >
                Subcategory <span className="text-[#111827]">*</span>
              </label>
              <select
                id="product-subcategory"
                required
                disabled={!selectedCategory}
                value={subcategoryName}
                onChange={(e) => setSubcategoryName(e.target.value)}
                className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-[14px] text-[#111827] focus:border-[#16A34A] focus:outline-none focus:ring-2 focus:ring-[#DCFCE7] disabled:bg-[#F9FAFB] disabled:text-[#9CA3AF]"
              >
                <option value="">
                  {selectedCategory ? 'Select subcategory' : 'Select subcategory'}
                </option>
                {categoryPreset.subcategories.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* 3. Product Attributes */}
        {visibleAttrCount > 0 && (
          <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-card">
            <div className="flex items-center gap-2.5 mb-5">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#EAF7EF] text-[#16A34A]">
                <svg
                  className="w-4.5 h-4.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 3l9 4.5-9 4.5-9-4.5L12 3zM3 12l9 4.5 9-4.5M3 16.5l9 4.5 9-4.5"
                  />
                </svg>
              </span>
              <h2 className="text-[16px] font-bold text-[#111827]">
                Product Attributes
              </h2>
            </div>

            <div className={`grid gap-4 ${attrGridColsClass}`}>
              {showSizeAttr && (
                <div>
                  <label
                    htmlFor="product-size"
                    className="block text-[13px] font-semibold text-[#111827] mb-1.5"
                  >
                    Size (Optional)
                  </label>
                  <select
                    id="product-size"
                    value={size}
                    onChange={(e) => setSize(e.target.value)}
                    className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-[14px] text-[#111827] focus:border-[#16A34A] focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
                  >
                    <option value="">Select size</option>
                    {categoryPreset.attributes.size?.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {showColorAttr && (
                <div>
                  <label
                    htmlFor="product-color"
                    className="block text-[13px] font-semibold text-[#111827] mb-1.5"
                  >
                    Color (Optional)
                  </label>
                  <select
                    id="product-color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-[14px] text-[#111827] focus:border-[#16A34A] focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
                  >
                    <option value="">Select color</option>
                    {categoryPreset.attributes.color?.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {showMaterialAttr && (
                <div>
                  <label
                    htmlFor="product-material"
                    className="block text-[13px] font-semibold text-[#111827] mb-1.5"
                  >
                    Material (Optional)
                  </label>
                  <select
                    id="product-material"
                    value={material}
                    onChange={(e) => setMaterial(e.target.value)}
                    className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-[14px] text-[#111827] focus:border-[#16A34A] focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
                  >
                    <option value="">Select material</option>
                    {categoryPreset.attributes.material?.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </section>
        )}

        {/* 4. Pricing & Stock */}
        <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-card">
          <div className="flex items-center gap-2.5 mb-5">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#EAF7EF] text-[#16A34A]">
              <svg
                className="w-4.5 h-4.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <rect x="3" y="5" width="18" height="14" rx="2.5" />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 9h6M9 12h4m-4 0l4 4"
                />
              </svg>
            </span>
            <h2 className="text-[16px] font-bold text-[#111827]">
              Pricing &amp; Stock
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="product-price"
                className="block text-[13px] font-semibold text-[#111827] mb-1.5"
              >
                Selling Price (₹) <span className="text-[#111827]">*</span>
              </label>
              <input
                id="product-price"
                type="number"
                min="1"
                step="any"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="e.g. 999"
                className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-[14px] text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#16A34A] focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
              />
            </div>

            <div>
              <label
                htmlFor="product-mrp"
                className="block text-[13px] font-semibold text-[#111827] mb-1.5"
              >
                MRP (₹) (Optional)
              </label>
              <input
                id="product-mrp"
                type="number"
                min="1"
                step="any"
                value={mrp}
                onChange={(e) => setMrp(e.target.value)}
                placeholder="e.g. 1299"
                className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-[14px] text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#16A34A] focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
              />
            </div>

            <div>
              <label
                htmlFor="product-stock"
                className="block text-[13px] font-semibold text-[#111827] mb-1.5"
              >
                Stock Quantity <span className="text-[#111827]">*</span>
              </label>
              <input
                id="product-stock"
                type="number"
                min="0"
                step="1"
                required
                value={stockQuantity}
                onChange={(e) => setStockQuantity(e.target.value)}
                placeholder="e.g. 50"
                className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-[14px] text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#16A34A] focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
              />
            </div>
          </div>
        </section>

        {/* 5. Return Policy */}
        <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-card">
          <div className="flex items-center gap-2.5 mb-5">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#EAF7EF] text-[#16A34A]">
              <svg
                className="w-4.5 h-4.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 3l7 3v5.5c0 4.5-3 8.3-7 9.5-4-1.2-7-5-7-9.5V6l7-3z"
                />
              </svg>
            </span>
            <h2 className="text-[16px] font-bold text-[#111827]">
              Return Policy
            </h2>
          </div>

          <div className="md:max-w-[380px]">
            <label
              htmlFor="product-return-policy"
              className="block text-[13px] font-semibold text-[#111827] mb-1.5"
            >
              Return Duration
            </label>
            <select
              id="product-return-policy"
              value={returnPolicy}
              onChange={(e) => setReturnPolicy(e.target.value)}
              className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-[14px] text-[#111827] focus:border-[#16A34A] focus:outline-none focus:ring-2 focus:ring-[#DCFCE7]"
            >
              {RETURN_POLICY_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* 6. Product Photos */}
        <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6 shadow-card">
          <div className="flex items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#EAF7EF] text-[#16A34A]">
                <svg
                  className="w-4.5 h-4.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <rect x="3" y="4" width="18" height="16" rx="2.5" />
                  <circle cx="8.5" cy="9.5" r="1.5" />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21 15l-4.5-4.5L7 20"
                  />
                </svg>
              </span>
              <h2 className="text-[16px] font-bold text-[#111827]">
                Product Photos
              </h2>
            </div>

            {photos.length > 0 && (
              <span className="text-[12.5px] font-medium text-[#6B7280]">
                {photos.length} / {MAX_PHOTOS} selected
              </span>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              handleAddFiles(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOver(true);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragOver(false);
              handleAddFiles(e.dataTransfer.files);
            }}
            className={`rounded-xl border-2 border-dashed px-5 py-7 transition-colors ${
              isDragOver
                ? 'border-[#16A34A] bg-[#F0FDF4]'
                : 'border-[#D1D5DB] bg-[#FAFAFB]/40'
            }`}
          >
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-8 text-center sm:text-left">
              <div className="flex items-center gap-3.5">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#EAF7EF] text-[#16A34A]">
                  <svg
                    className="w-6 h-6"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M7 16a4 4 0 01-.9-7.9A5.5 5.5 0 0117.5 9a3.5 3.5 0 01.5 7M12 12v8m0-8l-3 3m3-3l3 3"
                    />
                  </svg>
                </span>
                <div>
                  <p className="text-[14.5px] font-bold text-[#111827]">
                    Upload Product Photos
                  </p>
                  <p className="text-[12.5px] text-[#6B7280] mt-0.5">
                    JPG, PNG, WebP (Up to 5 MB each)
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center rounded-xl border border-[#16A34A] bg-white px-5 py-2 text-[13.5px] font-semibold text-[#16A34A] hover:bg-[#EAF7EF] transition-colors"
              >
                Choose Photos
              </button>
            </div>
          </div>

          {photos.length > 0 && (
            <div className="mt-5">
              <p className="text-[12px] font-medium text-[#6B7280] mb-3">
                The first photo is automatically used as the product cover image.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                {photos.map((photo, index) => (
                  <div
                    key={photo.id}
                    className="group relative aspect-square overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#F9FAFB]"
                  >
                    <img
                      src={photo.previewUrl}
                      alt={`Product upload ${index + 1}`}
                      className="h-full w-full object-cover"
                    />
                    {index === 0 && (
                      <span className="absolute left-2 top-2 rounded-md bg-[#16A34A] px-2 py-0.5 text-[10.5px] font-bold text-white shadow-sm">
                        Cover
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(photo.id)}
                      aria-label={`Remove photo ${index + 1}`}
                      className="absolute right-2 top-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white text-[13px] leading-none hover:bg-[#DC2626] transition-colors"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Bottom Form Actions */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3 pt-2">
          <Link
            to="/products"
            className="inline-flex items-center justify-center rounded-xl border border-[#D1D5DB] bg-white px-6 py-2.5 text-[14px] font-semibold text-[#111827] hover:bg-[#F9FAFB] transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#16A34A] hover:bg-[#15803D] px-6 py-2.5 text-[14px] font-semibold text-white shadow-sm transition-colors disabled:opacity-60"
          >
            <svg
              className="w-4 h-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M17 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M17 21v-8H7v8M7 3v5h8"
              />
            </svg>
            {saving ? 'Saving Product...' : 'Save Product'}
          </button>
        </div>
      </form>
    </div>
  );
};
