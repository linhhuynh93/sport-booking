import { Heart } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Loading } from '@/shared/ui/Spinner';
import { CourtArt } from '@/shared/ui/Sport';
import { Stars } from '@/shared/ui/Stars';
import { playerApi, playerKeys } from '../api';
import { FavoriteButton } from '../components/FavoriteButton';

export function FavoritesPage() {
  const { data = [], isLoading } = useQuery({ queryKey: playerKeys.favorites, queryFn: playerApi.favorites });

  return (
    <div className="container page">
      <div className="page-title">
        <h1>Sân yêu thích</h1>
        <div className="sub">Lưu lại sân hay chơi để đặt nhanh lần sau</div>
      </div>
      {isLoading && <Loading />}
      {!isLoading && data.length === 0 && (
        <EmptyState icon={Heart} text="Bấm biểu tượng trái tim ở trang sân để lưu sân hay chơi">
          <Link to="/" className="btn">
            Tìm sân
          </Link>
        </EmptyState>
      )}
      <div className="stack">
        {data.map((v) => (
          <div key={v.id} className="card row nowrap">
            <div className="fav-thumb">
              <CourtArt sport={v.sports[0]} />
            </div>
            <div className="grow">
              <Link to={`/venues/${String(v.id)}`}>
                <b>{v.name}</b>
              </Link>
              <div className="small muted">
                {v.address}, {v.district}
              </div>
              <Stars value={v.rating} />
            </div>
            <FavoriteButton venueId={v.id} initial />
          </div>
        ))}
      </div>
    </div>
  );
}
