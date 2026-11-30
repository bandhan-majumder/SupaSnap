import PictureView from "@/components/screens/camera/picture-view";
import { Image } from "expo-image";
import {
  Asset,
  getAssetInfoAsync,
  getAssetsAsync,
  getPermissionsAsync,
} from "expo-media-library";
import React, { useEffect, useState } from "react";
import { Alert, ScrollView, TouchableOpacity } from "react-native";
import { useTranslation } from "react-i18next";

export default function MediaLibrary() {
  const { t } = useTranslation();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [picture, setPicture] = React.useState<string>("");

  useEffect(() => {
    getAlbums();
  }, []);

  async function getAlbums() {
    try {
      const permission = await getPermissionsAsync();
      if (!permission.granted) {
        setAssets([]);
        return;
      }

      const albumAsset = await getAssetsAsync({
        mediaType: "photo",
        sortBy: "creationTime",
        first: 40,
      });
      setAssets(albumAsset.assets);
    } catch (error) {
      console.warn("Unable to load photo library:", error);
      setAssets([]);
    }
  }

  async function openPhoto(photo: Asset) {
    if (!photo.uri.startsWith("ph://")) {
      setPicture(photo.uri);
      return;
    }

    try {
      const { localUri } = await getAssetInfoAsync(photo);
      if (!localUri) {
        Alert.alert(t("profile.unableToPickImage"));
        return;
      }
      setPicture(localUri);
    } catch (error) {
      console.warn("Unable to open photo:", error);
      Alert.alert(t("profile.unableToPickImage"));
    }
  }

  if (picture) return <PictureView picture={picture} setPicture={setPicture} />;
  return (
    <>
      <ScrollView
        contentContainerStyle={{
          flexDirection: "row",
          flexWrap: "wrap",
        }}
      >
        {assets.map((photo) => (
          <TouchableOpacity
            key={photo.id}
            onPress={() => openPhoto(photo)}
            style={{
              width: "25%", 
              height: 100, 
            }}
          >
            <Image
              source={{ uri: photo.uri }}
              style={{
                width: "100%", 
                height: "100%",
              }}
            />
          </TouchableOpacity>
        ))}
      </ScrollView>
    </>
  );
}
