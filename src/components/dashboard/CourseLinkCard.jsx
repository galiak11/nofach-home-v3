import React from 'react';
import { motion } from 'framer-motion';
import { ExternalLink } from 'lucide-react';

export default function CourseLinkCard({ name, url, backgroundImage, description, index, buttonText = "פתח", buttonColor = "bg-blue-500", onClick }) {
    const handleClick = (e) => {
        e.preventDefault();
        if (onClick) {
            onClick({ name, url, description });
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, delay: index * 0.1 }}
            whileHover={{ scale: 1.02, y: -3 }}
            whileTap={{ scale: 0.98 }}
            className="block group cursor-pointer"
            onClick={handleClick}
        >
            <div 
                className="relative h-40 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden bg-cover bg-center"
                style={{ 
                    backgroundImage: backgroundImage ? `url('${backgroundImage}')` : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                }}
            >
                {/* Dark overlay for better text readability */}
                <div className="absolute inset-0 bg-black/40 group-hover:bg-black/30 transition-colors duration-300"></div>
                
                {/* Content */}
                <div className="relative h-full p-4 flex flex-col justify-between text-white">
                    <div>
                        <h3 className="font-bold text-lg mb-2 leading-tight">{name}</h3>
                        {description && (
                            <p className="text-sm text-gray-200 leading-relaxed">{description}</p>
                        )}
                    </div>
                    
                    {/* Bottom section with button */}
                    <div className="flex justify-between items-center">
                        <div className={`${buttonColor} hover:opacity-80 px-4 py-2 rounded-full text-sm font-medium transition-opacity`}>
                            {buttonText}
                        </div>
                        <div className="bg-white/20 hover:bg-white/30 p-2 rounded-full transition-colors">
                            <ExternalLink className="w-4 h-4" />
                        </div>
                    </div>
                </div>
            </div>
        </motion.div>
    );
}