import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, Modal, TextInput, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Menu, MoreHorizontal, X, ChevronLeft, ChevronRight, Plus, Edit3, Trash2, Camera } from 'lucide-react-native';
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/contexts/UserContext';
import * as ImagePicker from 'expo-image-picker';
import { uploadToCloudinary, deleteFromCloudinary } from '@/lib/cloudinary';

interface Post {
  id: string;
  user_id: string | null;
  author_name: string;
  author_avatar: string;
  content: string;
  created_at: string;
  updated_at: string;
  images: Array<{
    id: string;
    image_url: string;
    public_id?: string;
    display_order: number;
  }>;
}

const SAMPLE_IMAGES = [
  'https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&fit=crop',
  'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&fit=crop',
  'https://images.pexels.com/photos/3184291/pexels-photo-3184291.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&fit=crop',
  'https://images.pexels.com/photos/1457842/pexels-photo-1457842.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&fit=crop',
  'https://images.pexels.com/photos/1918291/pexels-photo-1918291.jpeg?auto=compress&cs=tinysrgb&w=400&h=300&fit=crop',
];

export default function HomeScreen() {
  const { profile, session } = useUser();

  const currentUserAvatar = profile?.avatar_url || 'https://images.pexels.com/photos/415829/pexels-photo-415829.jpeg?auto=compress&cs=tinysrgb&w=100&h=100&fit=crop';
  const currentUserName = profile?.full_name || session?.user?.email?.split('@')[0] || 'Guest User';

  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [currentImages, setCurrentImages] = useState<string[]>([]);
  const [currentImageIndex, setCurrentImageIndex] = useState<number>(0);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [content, setContent] = useState('');
  const [postImages, setPostImages] = useState<{ uri: string; public_id?: string }[]>([]);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  useEffect(() => {
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    try {
      setLoading(true);
      const { data: postsData, error: postsError } = await supabase
        .from('posts')
        .select(`
          *,
          images:post_images(id, image_url, public_id, display_order)
        `)
        .order('created_at', { ascending: false });

      if (postsError) throw postsError;

      const formattedPosts = (postsData || []).map((post) => ({
        ...post,
        images: (post.images || []).sort((a: any, b: any) => a.display_order - b.display_order),
      }));

      setPosts(formattedPosts);
    } catch (error) {
      console.error('Error fetching posts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePost = async () => {
    if (!content.trim()) return;

    try {
      const { data: postData, error: postError } = await supabase
        .from('posts')
        .insert({
          author_name: currentUserName,
          author_avatar: currentUserAvatar,
          content: content.trim(),
        })
        .select()
        .single();

      if (postError) throw postError;

      if (postImages.length > 0 && postData) {
        const imageRecords = [];
        for (let i = 0; i < postImages.length; i++) {
          const img = postImages[i];
          let imageUrl = img.uri;
          let publicId = img.public_id;

          // Upload if it's a local file
          if (!imageUrl.startsWith('http')) {
            const uploadResult = await uploadToCloudinary(imageUrl, 'bolt-expo-starter/posts');
            imageUrl = uploadResult.secure_url;
            publicId = uploadResult.public_id;
          }

          imageRecords.push({
            post_id: postData.id,
            image_url: imageUrl,
            public_id: publicId,
            display_order: i,
          });
        }

        if (imageRecords.length > 0) {
          const { error: imagesError } = await supabase
            .from('post_images')
            .insert(imageRecords);

          if (imagesError) throw imagesError;
        }
      }

      setContent('');
      setPostImages([]);
      setModalVisible(false);
      fetchPosts();
    } catch (error) {
      console.error('Error creating post:', error);
      Alert.alert('Error', 'Failed to create post. Please try again.');
    }
  };

  const handleUpdatePost = async () => {
    if (!editingPost || !content.trim()) return;

    try {
      // 1. Fetch existing images to identify what needs to be deleted
      const { data: existingImages } = await supabase
        .from('post_images')
        .select('id, public_id')
        .eq('post_id', editingPost.id);

      // 2. Identify images to delete from Cloudinary
      // Any public_id in existingImages that is NOT in postImages (new state) should be deleted
      const existingPublicIds = existingImages?.map(img => img.public_id).filter(id => id) as string[] || [];
      const currentPublicIds = postImages.map(img => img.public_id).filter(id => id) as string[];

      const publicIdsToDelete = existingPublicIds.filter(id => !currentPublicIds.includes(id));

      for (const publicId of publicIdsToDelete) {
        await deleteFromCloudinary(publicId);
      }

      // 3. Update Post Content
      const { error: postError } = await supabase
        .from('posts')
        .update({
          content: content.trim(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', editingPost.id);

      if (postError) throw postError;

      // 4. Update Images (Delete all DB rows and re-insert checks)
      const { error: deleteImagesError } = await supabase
        .from('post_images')
        .delete()
        .eq('post_id', editingPost.id);

      if (deleteImagesError) throw deleteImagesError;

      if (postImages.length > 0) {
        const imageRecords = [];
        for (let i = 0; i < postImages.length; i++) {
          const img = postImages[i];
          let imageUrl = img.uri;
          let publicId = img.public_id;

          // Upload if it's a local file
          if (!imageUrl.startsWith('http')) {
            const uploadResult = await uploadToCloudinary(imageUrl, 'bolt-expo-starter/posts');
            imageUrl = uploadResult.secure_url;
            publicId = uploadResult.public_id;
          }

          imageRecords.push({
            post_id: editingPost.id,
            image_url: imageUrl,
            public_id: publicId,
            display_order: i,
          });
        }

        if (imageRecords.length > 0) {
          const { error: imagesError } = await supabase
            .from('post_images')
            .insert(imageRecords);

          if (imagesError) throw imagesError;
        }
      }

      setContent('');
      setPostImages([]);
      setEditingPost(null);
      setModalVisible(false);
      fetchPosts();
    } catch (error) {
      console.error('Error updating post:', error);
      Alert.alert('Error', 'Failed to update post. Please try again.');
    }
  };

  const handleDeletePost = async (postId: string) => {
    try {
      // Fetch post images first
      const { data: postImagesData } = await supabase
        .from('post_images')
        .select('public_id')
        .eq('post_id', postId);

      if (postImagesData && postImagesData.length > 0) {
        for (const img of postImagesData) {
          if (img.public_id) {
            await deleteFromCloudinary(img.public_id);
          }
        }
      }

      const { error } = await supabase.from('posts').delete().eq('id', postId);

      if (error) throw error;

      fetchPosts();
      setOpenMenuId(null);
    } catch (error) {
      console.error('Error deleting post:', error);
      Alert.alert('Error', 'Failed to delete post. Please try again.');
    }
  };

  const openCreateModal = () => {
    setEditingPost(null);
    setContent('');
    setPostImages([]);
    setModalVisible(true);
  };

  const openEditModal = (post: Post) => {
    setEditingPost(post);
    setContent(post.content);
    setPostImages(post.images.map(img => ({ uri: img.image_url, public_id: img.public_id })));
    setModalVisible(true);
    setOpenMenuId(null);
  };

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setPostImages([...postImages, { uri: result.assets[0].uri }]);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const removeImage = (index: number) => {
    const newImages = [...postImages];
    newImages.splice(index, 1);
    setPostImages(newImages);
  };

  const handleImagePress = (images: string[], index: number) => {
    setCurrentImages(images);
    setCurrentImageIndex(index);
    setSelectedImage(images[index]);
  };

  const handlePrevImage = () => {
    if (currentImageIndex > 0) {
      const newIndex = currentImageIndex - 1;
      setCurrentImageIndex(newIndex);
      setSelectedImage(currentImages[newIndex]);
    }
  };

  const handleNextImage = () => {
    if (currentImageIndex < currentImages.length - 1) {
      const newIndex = currentImageIndex + 1;
      setCurrentImageIndex(newIndex);
      setSelectedImage(currentImages[newIndex]);
    }
  };

  const formatTimestamp = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));

    if (diffInMinutes < 60) {
      return `${diffInMinutes} minutes ago`;
    } else if (diffInMinutes < 1440) {
      const hours = Math.floor(diffInMinutes / 60);
      return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
    } else {
      return date.toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
      });
    }
  };



  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>

        <View style={styles.headerCenter}>
          <View style={styles.navLogoContainer}>
            <Image
              source={require('@/assets/images/logo.png')}
              style={styles.navLogo}
            />
          </View>
          <Text style={styles.headerTitle}>NUSRATHUL ISLAM SABHA</Text>
        </View>
        <TouchableOpacity>
          <View style={styles.avatarContainer}>
            <View style={styles.statusDot} />
            <Image source={{ uri: currentUserAvatar }} style={styles.headerAvatar} />
          </View>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.feed} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading posts...</Text>
          </View>
        ) : posts.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No posts yet</Text>
            <Text style={styles.emptyText}>Be the first to share something</Text>
          </View>
        ) : (
          posts.map((post) => {
            const postImages = post.images.map((img) => img.image_url);
            const isOwnPost = post.author_name === currentUserName;

            return (
              <View key={post.id} style={styles.post}>
                <View style={styles.postHeader}>
                  <View style={styles.authorInfo}>
                    <Image
                      source={{ uri: post.author_avatar || currentUserAvatar }}
                      style={styles.avatar}
                    />
                    <View>
                      <Text style={styles.authorName}>{post.author_name}</Text>
                      <Text style={styles.timestamp}>{formatTimestamp(post.created_at)}</Text>
                    </View>
                  </View>
                  {isOwnPost && profile?.user_role !== 'residence' && (
                    <View style={styles.menuContainer}>
                      <TouchableOpacity onPress={() => setOpenMenuId(openMenuId === post.id ? null : post.id)}>
                        <MoreHorizontal size={20} color="#999" strokeWidth={2} />
                      </TouchableOpacity>
                      {openMenuId === post.id && (
                        <>
                          <TouchableOpacity
                            style={{
                              position: 'absolute',
                              top: -10000,
                              bottom: -10000,
                              left: -10000,
                              right: -10000,
                              zIndex: 9998,
                              backgroundColor: 'transparent',
                            }}
                            activeOpacity={1}
                            onPress={() => setOpenMenuId(null)}
                          />
                          <View style={styles.dropdown}>
                            <TouchableOpacity
                              style={styles.menuItem}
                              onPress={() => openEditModal(post)}>
                              <Edit3 size={16} color="#0A3289" strokeWidth={2} />
                              <Text style={styles.menuItemText}>Edit</Text>
                            </TouchableOpacity>
                            <View style={styles.menuDivider} />
                            <TouchableOpacity
                              style={styles.menuItem}
                              onPress={() => handleDeletePost(post.id)}>
                              <Trash2 size={16} color="#ef4444" strokeWidth={2} />
                              <Text style={[styles.menuItemText, styles.menuItemDelete]}>Delete</Text>
                            </TouchableOpacity>
                          </View>
                        </>
                      )}
                    </View>
                  )}
                </View>

                <Text style={styles.postContent}>{post.content}</Text>

                {postImages.length > 0 && (
                  <>
                    <View style={styles.divider} />
                    <View style={styles.imagesContainer}>
                      {postImages.length >= 3 ? (
                        <>
                          <TouchableOpacity
                            style={styles.imageRow}
                            onPress={() => handleImagePress(postImages, 0)}>
                            <Image source={{ uri: postImages[0] }} style={styles.imageLarge} />
                          </TouchableOpacity>
                          <View style={styles.imageRow}>
                            <TouchableOpacity
                              style={{ flex: 1 }}
                              onPress={() => handleImagePress(postImages, 1)}>
                              <Image source={{ uri: postImages[1] }} style={styles.imageSmall} />
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={{ flex: 1 }}
                              onPress={() => handleImagePress(postImages, 2)}>
                              <Image source={{ uri: postImages[2] }} style={styles.imageSmall} />
                              {postImages.length > 3 && (
                                <View style={styles.imageOverlay}>
                                  <Text style={styles.overlayText}>+{postImages.length - 3}</Text>
                                </View>
                              )}
                            </TouchableOpacity>
                          </View>
                        </>
                      ) : (
                        <View style={styles.imageRow}>
                          {postImages.map((img, idx) => (
                            <TouchableOpacity
                              key={idx}
                              style={{ flex: 1 }}
                              onPress={() => handleImagePress(postImages, idx)}>
                              <Image source={{ uri: img }} style={styles.imageSmall} />
                            </TouchableOpacity>
                          ))}
                        </View>
                      )}
                    </View>
                  </>
                )}
              </View>
            );
          })
        )}
      </ScrollView>

      {profile?.user_role !== 'residence' && (
        <TouchableOpacity style={styles.fab} onPress={openCreateModal}>
          <Plus size={28} color="#fff" strokeWidth={2} />
        </TouchableOpacity>
      )}

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setModalVisible(false)}
          />
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingPost ? 'Edit Post' : 'Create Post'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <X size={24} color="#999" strokeWidth={2} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.form} showsVerticalScrollIndicator={false}>
              <Text style={styles.label}>Content</Text>
              <TextInput
                style={styles.textArea}
                placeholder="What's on your mind?"
                value={content}
                onChangeText={setContent}
                multiline
                numberOfLines={4}
              />

              <Text style={styles.label}>Images (Optional)</Text>

              <View style={styles.imagesContainer}>
                {postImages.map((img, index) => (
                  <View key={index} style={styles.imageInputContainer}>
                    <Image source={{ uri: img.uri }} style={{ width: 60, height: 60, borderRadius: 8, backgroundColor: '#eee' }} />
                    <TouchableOpacity
                      style={styles.removeButton}
                      onPress={() => removeImage(index)}>
                      <X size={20} color="#ef4444" strokeWidth={2} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>

              {postImages.length < 5 && (
                <TouchableOpacity style={styles.addImageButton} onPress={pickImage}>
                  <Camera size={20} color="#0A3289" strokeWidth={2} />
                  <Text style={styles.addImageText}> Pick Image</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={[styles.submitButton, !content.trim() && styles.submitButtonDisabled]}
                onPress={editingPost ? handleUpdatePost : handleCreatePost}
                disabled={!content.trim()}>
                <Text style={styles.submitButtonText}>
                  {editingPost ? 'Update Post' : 'Create Post'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={selectedImage !== null}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setSelectedImage(null)}>
        <View style={styles.imageModalOverlay}>
          <TouchableOpacity style={styles.closeButton} onPress={() => setSelectedImage(null)}>
            <X size={28} color="#fff" strokeWidth={2} />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={1}
            style={styles.navButton}
            onPress={handlePrevImage}
            disabled={currentImageIndex === 0}>
            <ChevronLeft
              size={32}
              color={currentImageIndex === 0 ? 'rgba(255,255,255,0.3)' : '#fff'}
              strokeWidth={2}
            />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={1}
            style={styles.imageModalContent}
            onPress={() => setSelectedImage(null)}>
            {selectedImage && (
              <Image source={{ uri: selectedImage }} style={styles.fullImage} resizeMode="contain" />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={1}
            style={[styles.navButton, styles.navButtonRight]}
            onPress={handleNextImage}
            disabled={currentImageIndex === currentImages.length - 1}>
            <ChevronRight
              size={32}
              color={currentImageIndex === currentImages.length - 1 ? 'rgba(255,255,255,0.3)' : '#fff'}
              strokeWidth={2}
            />
          </TouchableOpacity>

          <View style={styles.imageCounter}>
            <Text style={styles.counterText}>
              {currentImageIndex + 1} / {currentImages.length}
            </Text>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },

  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  navLogoContainer: {
    width: 40,
    height: 40,
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  navLogo: {
    width: '100%',
    height: '100%',
    resizeMode: 'contain',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0A3289',
    letterSpacing: 0.5,
  },
  avatarContainer: {
    position: 'relative',
  },
  statusDot: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#4ade80',
    borderWidth: 2,
    borderColor: '#fff',
    zIndex: 1,
  },
  headerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  feed: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
  },
  post: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginTop: 12,
    borderRadius: 20,
    padding: 20,
  },
  postHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  authorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginRight: 12,
  },
  authorName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  timestamp: {
    fontSize: 12,
    fontWeight: '500',
    color: '#999',
    lineHeight: 18,
  },
  menuContainer: {
    position: 'relative',
  },
  dropdown: {
    position: 'absolute',
    right: 0,
    top: 32,
    backgroundColor: '#fff',
    borderRadius: 12,
    minWidth: 120,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 100,
    zIndex: 9999,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  menuItemText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#000',
  },
  menuItemDelete: {
    color: '#ef4444',
  },
  menuDivider: {
    height: 1,
    backgroundColor: '#f0f0f0',
  },
  postContent: {
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 21,
    color: '#000',
    marginBottom: 12,
  },
  imagesContainer: {
    gap: 8,
  },
  imageRow: {
    flexDirection: 'row',
    gap: 8,
  },
  imageLarge: {
    width: '100%',
    height: 240,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
  },
  imageSmall: {
    width: '100%',
    height: 180,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
  },
  divider: {
    height: 1,
    backgroundColor: '#f0f0f0',
    marginVertical: 12,
  },
  imageOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  overlayText: {
    color: '#fff',
    fontSize: 32,
    fontWeight: '700',
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#0A3289',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 20,
    paddingBottom: Platform.OS === 'android' ? 20 : 40,
    paddingHorizontal: 20,
    height: Platform.OS === 'android' ? '90%' : undefined,
    maxHeight: Platform.OS === 'ios' ? '80%' : undefined,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
    lineHeight: 24,
  },
  form: {
    flex: 1,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#000',
    lineHeight: 21,
    marginBottom: 8,
  },
  textArea: {
    borderWidth: 1,
    borderColor: '#f0f0f0',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 15,
    lineHeight: 22,
    backgroundColor: '#f5f5f5',
    marginBottom: 16,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  imageInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  imageInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#f0f0f0',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 15,
    lineHeight: 22,
    backgroundColor: '#f5f5f5',
  },
  sampleButton: {
    backgroundColor: '#dbeafe',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  sampleButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0A3289',
  },
  removeButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#fee2e2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addImageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#dbeafe',
    borderRadius: 12,
    marginBottom: 16,
  },
  addImageText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0A3289',
  },
  submitButton: {
    backgroundColor: '#0A3289',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  submitButtonDisabled: {
    backgroundColor: '#e5e5e5',
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
    lineHeight: 24,
  },
  imageModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButton: {
    position: 'absolute',
    top: 48,
    right: 20,
    zIndex: 10,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageModalContent: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullImage: {
    width: '100%',
    height: '100%',
  },
  navButton: {
    position: 'absolute',
    left: 20,
    top: '50%',
    marginTop: -16,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 5,
  },
  navButtonRight: {
    left: 'auto',
    right: 20,
  },
  imageCounter: {
    position: 'absolute',
    bottom: 32,
    alignSelf: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  counterText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});
