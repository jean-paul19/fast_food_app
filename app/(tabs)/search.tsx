import {View, Text, FlatList, TextInput, TouchableOpacity, ScrollView} from 'react-native'
import {SafeAreaView} from "react-native-safe-area-context";
import useAppwrite from "@/lib/useAppwrite";
import {getCategories, getMenu} from "@/lib/appwrite";
import {useLocalSearchParams} from "expo-router";
import {useEffect, useState, useCallback} from "react";
import CartButton from "@/components/CartButton";
import cn from "clsx";
import MenuCard from "@/components/MenuCard";
import {MenuItem} from "@/type";

const PRICE_RANGES = [
    { label: "All", min: 0, max: Infinity },
    { label: "Under $10", min: 0, max: 10 },
    { label: "$10–$20", min: 10, max: 20 },
    { label: "Over $20", min: 20, max: Infinity },
];

const Search = () => {
    const {category: initialCategory, query: initialQuery} = useLocalSearchParams<{query: string; category: string}>()

    const [searchText, setSearchText] = useState(initialQuery ?? "");
    const [selectedCategory, setSelectedCategory] = useState(initialCategory ?? "");
    const [selectedPriceRange, setSelectedPriceRange] = useState(PRICE_RANGES[0]);

    const {data, refetch, loading} = useAppwrite({
        fn: getMenu,
        params: {
            category: selectedCategory,
            query: searchText,
            limit: 20,
        }
    });

    useEffect(() => {
        const timeout = setTimeout(() => {
            refetch({
                category: selectedCategory,
                query: searchText,
                limit: 20,
            });
        }, 400);

        return () => clearTimeout(timeout);
    }, [searchText, selectedCategory]);

    const {data: categories} = useAppwrite({fn: getCategories});

    const filteredData = (data ?? []).filter((item: any) => {
        return item.price >= selectedPriceRange.min && item.price < selectedPriceRange.max;
    });

    const ListHeader = useCallback(() => (
        <View className="my-5 gap-5">
            {/* Header */}
            <View className="flex-between flex-row">
                <View className="flex-start">
                    <Text className="small-bold uppercase text-primary">Search</Text>
                    <Text className="paragraph-semibold text-dark-100">Find your favorite food</Text>
                </View>
                <CartButton/>
            </View>

            {/* Search Input */}
            <View className="flex-row items-center bg-gray-100 rounded-xl px-4 py-3 gap-2">
                <TextInput
                    placeholder="Search for food..."
                    placeholderTextColor="#9ca3af"
                    value={searchText}
                    onChangeText={setSearchText}
                    className="flex-1 text-dark-100 paragraph-regular"
                />
                {searchText.length > 0 && (
                    <TouchableOpacity onPress={() => setSearchText("")}>
                        <Text className="text-gray-400 text-lg">✕</Text>
                    </TouchableOpacity>
                )}
            </View>

            {/* Category Filter */}
            <View className="gap-2">
                <Text className="paragraph-semibold text-dark-100">Category</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View className="flex-row gap-2">
                        <TouchableOpacity
                            onPress={() => setSelectedCategory("")}
                            className={cn(
                                "px-4 py-2 rounded-full border",
                                selectedCategory === ""
                                    ? "bg-primary border-primary"
                                    : "bg-white border-gray-200"
                            )}
                        >
                            <Text className={cn(
                                "paragraph-regular",
                                selectedCategory === "" ? "text-white" : "text-gray-500"
                            )}>
                                All
                            </Text>
                        </TouchableOpacity>

                        {(categories ?? []).map((cat: any) => (
                            <TouchableOpacity
                                key={cat.$id}
                                onPress={() => setSelectedCategory(cat.$id)}
                                className={cn(
                                    "px-4 py-2 rounded-full border",
                                    selectedCategory === cat.$id
                                        ? "bg-primary border-primary"
                                        : "bg-white border-gray-200"
                                )}
                            >
                                <Text className={cn(
                                    "paragraph-regular",
                                    selectedCategory === cat.$id ? "text-white" : "text-gray-500"
                                )}>
                                    {cat.name}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </ScrollView>
            </View>

            {/* Price Range Filter */}
            <View className="gap-2">
                <Text className="paragraph-semibold text-dark-100">Price Range</Text>
                <View className="flex-row gap-2 flex-wrap">
                    {PRICE_RANGES.map((range) => (
                        <TouchableOpacity
                            key={range.label}
                            onPress={() => setSelectedPriceRange(range)}
                            className={cn(
                                "px-4 py-2 rounded-full border",
                                selectedPriceRange.label === range.label
                                    ? "bg-primary border-primary"
                                    : "bg-white border-gray-200"
                            )}
                        >
                            <Text className={cn(
                                "paragraph-regular",
                                selectedPriceRange.label === range.label ? "text-white" : "text-gray-500"
                            )}>
                                {range.label}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </View>
        </View>
    ), [searchText, selectedCategory, selectedPriceRange, categories]);

    return (
        <SafeAreaView className="bg-white h-full">
            {/* Search input OUTSIDE the FlatList */}
            <View className="px-5 pt-5 gap-5">
                <View className="flex-between flex-row">
                    <View className="flex-start">
                        <Text className="small-bold uppercase text-primary">Search</Text>
                        <Text className="paragraph-semibold text-dark-100">Find your favorite food</Text>
                    </View>
                    <CartButton/>
                </View>

                <View className="flex-row items-center bg-gray-100 rounded-xl px-4 py-3 gap-2">
                    <TextInput
                        placeholder="Search for food..."
                        placeholderTextColor="#9ca3af"
                        value={searchText}
                        onChangeText={setSearchText}
                        className="flex-1 text-dark-100 paragraph-regular"
                    />
                    {searchText.length > 0 && (
                        <TouchableOpacity onPress={() => setSearchText("")}>
                            <Text className="text-gray-400 text-lg">✕</Text>
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            {/* FlatList with only filters in the header */}
            <FlatList
                data={filteredData}
                renderItem={({item, index}) => {
                    const isFirstRightColItem = index % 2 === 0;
                    return (
                        <View className={cn("flex-1 max-w-[48%]", !isFirstRightColItem ? 'mt-10' : 'mt-0')}>
                            <MenuCard item={item as unknown as MenuItem}/>
                        </View>
                    )
                }}
                keyExtractor={item => item.$id}
                numColumns={2}
                columnWrapperStyle={{gap: 28}}
                contentContainerStyle={{gap: 28, paddingHorizontal: 20, paddingBottom: 128}}
                ListHeaderComponent={() => (
                    <View className="gap-5 mb-2">
                        {/* Category Filter */}
                        <View className="gap-2">
                            <Text className="paragraph-semibold text-dark-100">Category</Text>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                <View className="flex-row gap-2">
                                    <TouchableOpacity
                                        onPress={() => setSelectedCategory("")}
                                        className={cn("px-4 py-2 rounded-full border", selectedCategory === "" ? "bg-primary border-primary" : "bg-white border-gray-200")}
                                    >
                                        <Text className={cn("paragraph-regular", selectedCategory === "" ? "text-white" : "text-gray-500")}>All</Text>
                                    </TouchableOpacity>
                                    {(categories ?? []).map((cat: any) => (
                                        <TouchableOpacity
                                            key={cat.$id}
                                            onPress={() => setSelectedCategory(cat.$id)}
                                            className={cn("px-4 py-2 rounded-full border", selectedCategory === cat.$id ? "bg-primary border-primary" : "bg-white border-gray-200")}
                                        >
                                            <Text className={cn("paragraph-regular", selectedCategory === cat.$id ? "text-white" : "text-gray-500")}>{cat.name}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </ScrollView>
                        </View>

                        {/* Price Range Filter */}
                        <View className="gap-2">
                            <Text className="paragraph-semibold text-dark-100">Price Range</Text>
                            <View className="flex-row gap-2 flex-wrap">
                                {PRICE_RANGES.map((range) => (
                                    <TouchableOpacity
                                        key={range.label}
                                        onPress={() => setSelectedPriceRange(range)}
                                        className={cn("px-4 py-2 rounded-full border", selectedPriceRange.label === range.label ? "bg-primary border-primary" : "bg-white border-gray-200")}
                                    >
                                        <Text className={cn("paragraph-regular", selectedPriceRange.label === range.label ? "text-white" : "text-gray-500")}>{range.label}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                    </View>
                )}
                ListEmptyComponent={() => !loading && (
                    <View className="items-center mt-10">
                        <Text className="paragraph-regular text-gray-400">No results found</Text>
                    </View>
                )}
            />
        </SafeAreaView>
    )
}

export default Search