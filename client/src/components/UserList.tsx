import React, { useEffect, useState } from 'react';
import { socket } from '../socket';
import type { User } from '../types';

export const UserList: React.FC = () => {
    const [users, setUsers] = useState<User[]>([]);

    useEffect(() => {
        socket.on('user_update', (data: { users: User[] }) => {
            setUsers(data.users);
        });
        return () => {
            socket.off('user_update');
        };
    }, []);

    return (
        <div className="users-list">
            <h3 style={{ margin: '0 0 8px 0', fontSize: '14px' }}>Active Users ({users.length})</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {users.map(u => (
                    <div key={u.id} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}>
                        <span style={{
                            width: '8px',
                            height: '8px',
                            borderRadius: '50%',
                            backgroundColor: u.color,
                            display: 'inline-block'
                        }} />
                        {u.username} {u.id === socket.id && '(You)'}
                    </div>
                ))}
            </div>
        </div>
    );
};
