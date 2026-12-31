import { createContext, useContext, useState } from 'react';

const CompareContext = createContext(null);

export function CompareProvider({ children }) {
  const [compareItems, setCompareItems] = useState([]);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [recentlyViewed, setRecentlyViewed] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('cgh_recently_viewed') || '[]');
    } catch {
      return [];
    }
  });

  const toggleCompare = (gadget) => {
    setCompareItems((prev) => {
      const exists = prev.some((item) => item._id === gadget._id);
      if (exists) {
        return prev.filter((item) => item._id !== gadget._id);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), gadget];
      }
      return [...prev, gadget];
    });
  };

  const removeCompare = (id) => {
    setCompareItems((prev) => prev.filter((item) => item._id !== id));
  };

  const clearCompare = () => setCompareItems([]);

  const recordViewed = (gadget) => {
    if (!gadget?._id) return;
    setRecentlyViewed((prev) => {
      const compact = {
        _id: gadget._id,
        title: gadget.title,
        price: gadget.price,
        listingType: gadget.listingType,
        condition: gadget.condition,
        categoryName: gadget.categoryName,
        university: gadget.university,
        images: gadget.images
      };
      const updated = [compact, ...prev.filter((item) => item._id !== gadget._id)].slice(0, 8);
      localStorage.setItem('cgh_recently_viewed', JSON.stringify(updated));
      return updated;
    });
  };

  return (
    <CompareContext.Provider
      value={{
        compareItems,
        isCompareOpen,
        setIsCompareOpen,
        toggleCompare,
        removeCompare,
        clearCompare,
        recentlyViewed,
        recordViewed
      }}
    >
      {children}
    </CompareContext.Provider>
  );
}

export function useCompare() {
  return useContext(CompareContext);
}
