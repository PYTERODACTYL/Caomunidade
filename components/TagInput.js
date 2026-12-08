import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, FlatList } from 'react-native';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { COLORS } from '../constants/colors';
import { FontAwesome5 } from '@expo/vector-icons';

const TagInput = ({ onTagsChange }) => {
    const [inputValue, setInputValue] = useState('');
    const [tags, setTags] = useState([]);
    const [allTagsFromDB, setAllTagsFromDB] = useState([]);
    const [suggestions, setSuggestions] = useState([]);

    useEffect(() => {
        const fetchTags = async () => {
            const querySnapshot = await getDocs(collection(db, "tags"));
            const dbTags = querySnapshot.docs.map(doc => doc.id);
            setAllTagsFromDB(dbTags);
        };
        fetchTags();
    }, []);

    const handleInputChange = (text) => {
        setInputValue(text);
        if (text) {
            const filteredSuggestions = allTagsFromDB.filter(
                tag => tag.toLowerCase().startsWith(text.toLowerCase()) && !tags.includes(tag)
            );
            setSuggestions(filteredSuggestions);
        } else {
            setSuggestions([]);
        }
    };

    const addTag = (tag) => {
        const newTag = tag.trim().toLowerCase();
        if (newTag && !tags.includes(newTag)) {
            const newTags = [...tags, newTag];
            setTags(newTags);
            onTagsChange(newTags);
        }
        setInputValue('');
        setSuggestions([]);
    };

    const removeTag = (tagToRemove) => {
        const newTags = tags.filter(tag => tag !== tagToRemove);
        setTags(newTags);
        onTagsChange(newTags);
    };

    return (
        <View>
            <Text style={styles.label}>Tags:</Text>
            <View style={styles.tagsContainer}>
                {tags.map((tag, index) => (
                    <View key={index} style={styles.tagPill}>
                        <Text style={styles.tagText}>{tag}</Text>
                        <TouchableOpacity onPress={() => removeTag(tag)}>
                            <FontAwesome5 name="times" size={16} color={COLORS.white} />
                        </TouchableOpacity>
                    </View>
                ))}
            </View>

            <View style={styles.inputContainer}>
                <TextInput
                    style={styles.input}
                    value={inputValue}
                    onChangeText={handleInputChange}
                    placeholder="Adicione tags (ex: dócil)"
                />
                <TouchableOpacity style={styles.addButton} onPress={() => addTag(inputValue)}>
                    <FontAwesome5 name="plus" size={20} color={COLORS.white} />
                </TouchableOpacity>
            </View>

            {suggestions.length > 0 && (
                <FlatList
                    style={styles.suggestionsList}
                    data={suggestions}
                    keyExtractor={item => item}
                    renderItem={({ item }) => (
                        <TouchableOpacity style={styles.suggestionItem} onPress={() => addTag(item)}>
                            <Text>{item}</Text>
                        </TouchableOpacity>
                    )}
                />
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    label: { fontSize: 20, fontWeight: 'bold', color: COLORS.textSecondary, marginBottom: 8, marginTop: 15 },
    tagsContainer: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 10 },
    tagPill: { flexDirection: 'row', backgroundColor: COLORS.secondaryAccent, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, margin: 4, alignItems: 'center' },
    tagText: { color: COLORS.white, fontWeight: 'bold', marginRight: 8 },
    inputContainer: { flexDirection: 'row' },
    input: { flex: 1, borderWidth: 1, borderColor: COLORS.grey, backgroundColor: COLORS.white, padding: 12, borderRadius: 8, fontSize: 16 },
    addButton: { backgroundColor: COLORS.primary, padding: 12, borderRadius: 8, marginLeft: 10, justifyContent: 'center' },
    suggestionsList: { maxHeight: 120, backgroundColor: COLORS.white, borderRadius: 8, marginTop: 5, borderWidth: 1, borderColor: COLORS.grey },
    suggestionItem: { padding: 12, borderBottomWidth: 1, borderBottomColor: COLORS.grey },
});

export default TagInput;